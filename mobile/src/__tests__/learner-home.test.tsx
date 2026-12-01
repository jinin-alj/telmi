import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ApiError } from '@/api/client';
import * as studyApi from '@/api/study';
import * as teachingApi from '@/api/teaching';
import type { StudentProgress, StudySession } from '@/api/types';
import { LearnerHome } from '@/features/learner/learner-home';

jest.mock('@/api/study');
jest.mock('@/api/teaching');
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-router', () => {
  // Run focus effects straight away, since there is no navigator in these tests
  const { useEffect } = jest.requireActual('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (effect: () => void) => useEffect(effect, [effect]),
    usePathname: () => '/',
  };
});

const mockedStudy = jest.mocked(studyApi);
const mockedTeaching = jest.mocked(teachingApi);

const LEARNER = {
  id: 'user-1',
  username: 'uni_maria',
  display_name: 'Maria',
  role: 'learner' as const,
};

const SUBJECT = { id: 'subject-1', name: 'Chemistry', subject: 'Chemistry', join_code: 'FTB63U' };

const PROGRESS: StudentProgress = {
  mascot: { level: 1, understood_ideas: 0, ideas_to_next_level: 5 },
  classrooms: [
    {
      classroom: SUBJECT,
      units: [
        {
          unit_id: 'unit-1',
          title: 'Redox reactions',
          sessions_completed: 0,
          latest_coverage_percent: null,
          best_coverage_percent: null,
          ideas_understood: 0,
          total_ideas: null,
          still_missing: [],
          next_step: null,
        },
      ],
    },
  ],
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('asks for a first subject when there are none', async () => {
  mockedStudy.getMyProgress.mockResolvedValue({ ...PROGRESS, classrooms: [] });
  await render(<LearnerHome user={LEARNER} onSignOut={jest.fn()} />);

  expect(await screen.findByText(/Add a subject you're studying/)).toBeTruthy();
  // A learner's subject is theirs alone, so there is no join code or class to join
  expect(screen.queryByText(/join code/i)).toBeNull();
});

it('adds a subject and shows it', async () => {
  mockedStudy.getMyProgress.mockResolvedValueOnce({ ...PROGRESS, classrooms: [] });
  mockedStudy.getMyProgress.mockResolvedValueOnce(PROGRESS);
  mockedTeaching.createSubject.mockResolvedValue(SUBJECT);
  await render(<LearnerHome user={LEARNER} onSignOut={jest.fn()} />);

  await fireEvent.changeText(await screen.findByLabelText('Subject'), ' Chemistry ');
  await fireEvent.press(screen.getByRole('button', { name: 'Add subject' }));

  expect(mockedTeaching.createSubject).toHaveBeenCalledWith('Chemistry');
  expect(await screen.findByRole('header', { name: 'Chemistry' })).toBeTruthy();
});

it('opens the add-a-topic form in words for the learner', async () => {
  mockedStudy.getMyProgress.mockResolvedValue(PROGRESS);
  await render(<LearnerHome user={LEARNER} onSignOut={jest.fn()} />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Add a topic to Chemistry' }));

  expect(screen.getByRole('header', { name: 'Add a topic' })).toBeTruthy();
  expect(screen.getByLabelText('Topic')).toBeTruthy();
  expect(screen.queryByText(/Students never see this/)).toBeNull();
});

it('starts a session on a topic and opens it', async () => {
  mockedStudy.getMyProgress.mockResolvedValue(PROGRESS);
  mockedStudy.startSession.mockResolvedValue({ id: 'session-1' } as StudySession);
  await render(<LearnerHome user={LEARNER} onSignOut={jest.fn()} />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Explain Redox reactions' }));

  expect(mockedStudy.startSession).toHaveBeenCalledWith('unit-1', 'en');
  await waitFor(() =>
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/session/[sessionId]',
      params: { sessionId: 'session-1' },
    }),
  );
});

it('says when the sessions for today are used up', async () => {
  mockedStudy.getMyProgress.mockResolvedValue(PROGRESS);
  mockedStudy.startSession.mockRejectedValue(
    new ApiError(429, 'No sessions left for today', 'daily_limit_reached'),
  );
  await render(<LearnerHome user={LEARNER} onSignOut={jest.fn()} />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Explain Redox reactions' }));

  expect(await screen.findByText(/That's all your sessions for today/)).toBeTruthy();
  expect(router.push).not.toHaveBeenCalled();
});
