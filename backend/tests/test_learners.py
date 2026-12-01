from datetime import UTC, datetime, timedelta

import httpx
from fastapi.testclient import TestClient
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models import StudySession
from tests.fakes import FakeChatModel
from tests.helpers import (
    MATERIAL,
    TEST_PASSWORD,
    change_settings,
    checker_reply,
    create_class_with_unit,
    finish_session,
    sign_up_as,
)


def start(client: TestClient, headers: dict[str, str], unit_id: str) -> int:
    """Try to start a session and return the status code."""
    response: httpx.Response = client.post("/sessions", json={"unit_id": unit_id}, headers=headers)
    return response.status_code


def test_learner_sign_up_needs_the_adult_box_ticked(client: TestClient) -> None:
    form = {
        "username": "uni_maria",
        "display_name": "Maria",
        "password": TEST_PASSWORD,
        "role": "learner",
    }

    refused = client.post("/auth/register", json=form)
    accepted = client.post("/auth/register", json={**form, "confirmed_adult": True})

    assert refused.status_code == 422
    assert refused.json()["code"] == "invalid_input"
    assert accepted.status_code == 201
    assert accepted.json()["user"]["role"] == "learner"


def test_students_and_teachers_sign_up_without_the_adult_box(client: TestClient) -> None:
    for username, role in [("ana_g", "student"), ("ms_lopez", "teacher")]:
        response = client.post(
            "/auth/register",
            json={
                "username": username,
                "display_name": username,
                "password": TEST_PASSWORD,
                "role": role,
            },
        )
        assert response.status_code == 201


def test_learner_adds_material_and_explains_it(
    client: TestClient, fake_chat_model: FakeChatModel
) -> None:
    learner = sign_up_as(client, "uni_maria", "learner")
    subject_id, _join_code, unit_id = create_class_with_unit(client, learner)

    uploaded = client.post(
        f"/classrooms/{subject_id}/material-text",
        files={"file": ("notes.md", MATERIAL.encode())},
        headers=learner,
    )
    progress = client.get("/progress/me", headers=learner).json()
    session = client.post("/sessions", json={"unit_id": unit_id}, headers=learner)
    fake_chat_model.queue_reply("Ooh, where does the oxygen go?")
    turn = client.post(
        f"/sessions/{session.json()['id']}/turns",
        json={"text": "Plants make glucose from light, water and carbon dioxide."},
        headers=learner,
    )
    finished = finish_session(
        client, fake_chat_model, learner, session.json()["id"], checker_reply([1, 2])
    )

    assert uploaded.status_code == 200
    assert "chloroplasts" in uploaded.json()["text"]
    assert [entry["classroom"]["id"] for entry in progress["classrooms"]] == [subject_id]
    assert [unit["unit_id"] for unit in progress["classrooms"][0]["units"]] == [unit_id]
    assert session.status_code == 201
    assert turn.status_code == 200
    assert finished.status_code == 200
    assert finished.json()["coverage_percent"] is not None


def test_learner_sees_only_their_own_subjects(client: TestClient) -> None:
    maria = sign_up_as(client, "uni_maria", "learner")
    leo = sign_up_as(client, "uni_leo", "learner")
    subject_id, _join_code, unit_id = create_class_with_unit(client, maria)

    listed = client.get("/classrooms", headers=leo).json()
    units = client.get(f"/classrooms/{subject_id}/units", headers=leo)
    added = client.post(
        f"/classrooms/{subject_id}/units",
        json={"title": "Respiration", "material": MATERIAL},
        headers=leo,
    )
    started = start(client, leo, unit_id)

    assert listed == []
    assert units.status_code == 404
    assert added.status_code == 404
    assert started == 404


def test_nobody_can_join_a_learners_subject(client: TestClient) -> None:
    learner = sign_up_as(client, "uni_maria", "learner")
    student = sign_up_as(client, "ana_g", "student")
    _subject_id, join_code, _unit_id = create_class_with_unit(client, learner)

    response = client.post("/classrooms/join", json={"join_code": join_code}, headers=student)

    assert response.status_code == 404
    assert response.json()["code"] == "unknown_join_code"


def test_learner_cannot_join_a_school_class(client: TestClient) -> None:
    teacher = sign_up_as(client, "ms_lopez", "teacher")
    learner = sign_up_as(client, "uni_maria", "learner")
    _classroom_id, join_code, _unit_id = create_class_with_unit(client, teacher)

    response = client.post("/classrooms/join", json={"join_code": join_code}, headers=learner)

    assert response.status_code == 403
    assert response.json()["code"] == "students_only"


def test_learner_has_no_class_dashboard(client: TestClient) -> None:
    learner = sign_up_as(client, "uni_maria", "learner")
    subject_id, _join_code, _unit_id = create_class_with_unit(client, learner)

    response = client.get(f"/classrooms/{subject_id}/dashboard", headers=learner)

    assert response.status_code == 403
    assert response.json()["code"] == "teachers_only"


def test_school_roles_keep_their_limits(client: TestClient) -> None:
    teacher = sign_up_as(client, "ms_lopez", "teacher")
    student = sign_up_as(client, "ana_g", "student")
    _classroom_id, _join_code, unit_id = create_class_with_unit(client, teacher)

    created = client.post(
        "/classrooms", json={"name": "Fake", "subject": "Biology"}, headers=student
    )

    assert created.status_code == 403
    assert start(client, teacher, unit_id) == 403


def test_learner_sessions_stop_at_the_daily_limit(client: TestClient) -> None:
    change_settings(client, {"learner_daily_sessions": 2})
    learner = sign_up_as(client, "uni_maria", "learner")
    _subject_id, _join_code, unit_id = create_class_with_unit(client, learner)

    statuses = [start(client, learner, unit_id) for _attempt in range(3)]
    refused = client.post("/sessions", json={"unit_id": unit_id}, headers=learner)

    assert statuses == [201, 201, 429]
    assert refused.json()["code"] == "daily_limit_reached"


def test_learner_sessions_from_yesterday_do_not_count(client: TestClient, db: Session) -> None:
    change_settings(client, {"learner_daily_sessions": 1})
    learner = sign_up_as(client, "uni_maria", "learner")
    _subject_id, _join_code, unit_id = create_class_with_unit(client, learner)
    assert start(client, learner, unit_id) == 201

    yesterday = datetime.now(UTC) - timedelta(hours=25)
    db.execute(update(StudySession).values(started_at=yesterday))
    db.commit()

    assert start(client, learner, unit_id) == 201


def test_school_students_have_no_daily_limit(client: TestClient) -> None:
    change_settings(client, {"learner_daily_sessions": 1})
    teacher = sign_up_as(client, "ms_lopez", "teacher")
    student = sign_up_as(client, "ana_g", "student")
    _classroom_id, join_code, unit_id = create_class_with_unit(client, teacher)
    client.post("/classrooms/join", json={"join_code": join_code}, headers=student)

    assert [start(client, student, unit_id) for _attempt in range(3)] == [201, 201, 201]
