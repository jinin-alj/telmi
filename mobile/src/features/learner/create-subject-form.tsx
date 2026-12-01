import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { createSubject } from '@/api/teaching';
import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/error-message';
import { TextField } from '@/components/text-field';
import { validateSubject } from '@/features/teacher/validation';
import { errorText } from '@/i18n/error-text';
import { useTexts } from '@/i18n/language-context';
import { colors, spacing, textStyles } from '@/theme';

/** Add a subject the learner is studying; it appears in their list straight away. */
export function CreateSubjectForm({ onCreated }: { onCreated: () => void }) {
  const texts = useTexts();
  const [subject, setSubject] = useState('');
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function handleCreate() {
    const nextSubjectError = validateSubject(subject, texts);
    setSubjectError(nextSubjectError);
    setFormError(null);
    if (nextSubjectError) {
      return;
    }

    setCreating(true);
    try {
      await createSubject(subject.trim());
      setSubject('');
      onCreated();
    } catch (error) {
      setFormError(errorText(error, texts, texts.createSubject.failed));
    } finally {
      setCreating(false);
    }
  }

  return (
    <View>
      <Text accessibilityRole="header" style={styles.heading}>
        {texts.createSubject.heading}
      </Text>
      <TextField
        label={texts.createSubject.name}
        hint={texts.createSubject.nameHint}
        error={subjectError}
        value={subject}
        onChangeText={setSubject}
        onSubmitEditing={handleCreate}
      />
      <ErrorMessage message={formError} style={styles.error} />
      <Button label={texts.createSubject.submit} onPress={handleCreate} loading={creating} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    ...textStyles.section,
    color: colors.text,
    marginBottom: spacing.small,
  },
  error: {
    marginBottom: spacing.small,
  },
});
