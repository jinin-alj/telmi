import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { getMyProgress } from '@/api/study';
import type { StudentProgress, User } from '@/api/types';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Columns } from '@/components/columns';
import { ErrorMessage } from '@/components/error-message';
import { Loading } from '@/components/loading';
import { Mascot } from '@/components/mascot';
import { PipNote } from '@/components/pip-note';
import { Screen } from '@/components/screen';
import { CreateSubjectForm } from '@/features/learner/create-subject-form';
import { UnitRow } from '@/features/student/unit-row';
import { useStartSession } from '@/features/student/use-start-session';
import { AddUnitForm } from '@/features/teacher/add-unit-form';
import { useIsWide } from '@/hooks/use-is-wide';
import { errorText } from '@/i18n/error-text';
import { useTexts } from '@/i18n/language-context';
import { colors, cornerRadius, spacing, textStyles } from '@/theme';

type LearnerHomeProps = {
  user: User;
  onSignOut: () => void;
};

/** A learner's own subjects: add notes for a topic, then explain it to Pip. */
export function LearnerHome({ user, onSignOut }: LearnerHomeProps) {
  const isWide = useIsWide();
  const texts = useTexts();
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // The subject whose add-a-topic form is open, if any
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const { startingUnitId, start } = useStartSession(setErrorMessage);

  const loadProgress = useCallback(() => {
    getMyProgress()
      .then((loaded) => {
        setProgress(loaded);
        setErrorMessage(null);
      })
      .catch((error: unknown) => {
        setErrorMessage(errorText(error, texts, texts.learnerHome.loadFailed));
      });
  }, [texts]);

  // Reload when returning from a session so Pip and last results are up to date
  useFocusEffect(loadProgress);

  function handleTopicAdded() {
    setAddingTo(null);
    loadProgress();
  }

  return (
    <Screen width="wide" topBar>
      <Text accessibilityRole="header" style={styles.title}>
        {texts.studentHome.greeting(user.display_name)}
      </Text>

      <ErrorMessage message={errorMessage} style={styles.error} />

      {progress === null && errorMessage === null ? (
        <Loading label={texts.learnerHome.loading} />
      ) : null}

      {progress !== null ? (
        <>
          <Mascot mascot={progress.mascot} />
          <Text style={styles.notice}>{texts.learnerHome.aiNotice}</Text>

          <Columns
            leftShare={2}
            left={
              <>
                {progress.classrooms.length === 0 ? (
                  <PipNote mood="curious">
                    <Text style={styles.empty}>{texts.learnerHome.empty}</Text>
                  </PipNote>
                ) : null}

                {progress.classrooms.map(({ classroom, units }) => (
                  <View key={classroom.id} style={styles.subject}>
                    <Text accessibilityRole="header" style={styles.subjectName}>
                      {classroom.subject}
                    </Text>
                    {units.length === 0 && addingTo !== classroom.id ? (
                      <PipNote mood="curious">
                        <Text style={styles.empty}>{texts.learnerHome.noTopics}</Text>
                      </PipNote>
                    ) : null}
                    <View style={isWide ? styles.unitGrid : null}>
                      {units.map((unit) => (
                        <UnitRow
                          key={unit.unit_id}
                          unit={unit}
                          starting={startingUnitId === unit.unit_id}
                          disabled={startingUnitId !== null}
                          onStart={() => start(unit.unit_id)}
                        />
                      ))}
                    </View>
                    {addingTo === classroom.id ? (
                      <AddUnitForm
                        classroomId={classroom.id}
                        onAdded={handleTopicAdded}
                        onCancel={() => setAddingTo(null)}
                        forSelf
                      />
                    ) : (
                      <View style={styles.addTopic}>
                        <Button
                          label={texts.learnerHome.addTopic(classroom.subject)}
                          variant="secondary"
                          onPress={() => setAddingTo(classroom.id)}
                        />
                      </View>
                    )}
                  </View>
                ))}
              </>
            }
            rightShare={1}
            right={
              <Card style={isWide ? null : styles.createSubject}>
                <CreateSubjectForm onCreated={loadProgress} />
              </Card>
            }
          />
        </>
      ) : null}

      {/* On wide screens the top bar has Sign out */}
      {!isWide ? (
        <Button label={texts.nav.signOut} variant="secondary" onPress={onSignOut} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...textStyles.title,
    color: colors.text,
    marginBottom: spacing.medium,
  },
  error: {
    marginBottom: spacing.medium,
  },
  notice: {
    ...textStyles.body,
    color: colors.text,
    backgroundColor: colors.warningSoft,
    borderRadius: cornerRadius,
    padding: spacing.small,
    marginVertical: spacing.medium,
  },
  empty: {
    ...textStyles.body,
    color: colors.mutedText,
    marginVertical: spacing.small,
  },
  subject: {
    marginBottom: spacing.large,
  },
  subjectName: {
    ...textStyles.section,
    color: colors.text,
    marginBottom: spacing.small,
  },
  unitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.medium,
  },
  addTopic: {
    marginTop: spacing.small,
  },
  createSubject: {
    marginTop: spacing.large,
  },
});
