import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useIsLearner } from '@/auth/auth-context';
import { useTexts } from '@/i18n/language-context';
import { colors, minimumTouchSize, textStyles } from '@/theme';

/** Go back to the home screen already open, so Back never lands on a second copy of it. */
export function goHome() {
  if (router.canDismiss()) {
    router.dismissTo('/');
  } else {
    // Opened straight from a link, so there is no home screen underneath yet
    router.replace('/');
  }
}

/** "‹ My classes" link back to the home screen; learners have subjects instead. */
export function BackToHome() {
  const texts = useTexts();
  const isLearner = useIsLearner();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isLearner ? texts.nav.backToSubjects : texts.nav.backToClasses}
      onPress={goHome}
      style={styles.back}
    >
      <Text style={styles.label}>
        {isLearner ? texts.nav.backToSubjectsShort : texts.nav.backToClassesShort}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  back: {
    minHeight: minimumTouchSize,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  label: {
    ...textStyles.body,
    color: colors.link,
  },
});
