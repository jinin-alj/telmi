import { Pressable, StyleSheet, Text, View } from 'react-native';

import { WarningIcon } from '@/components/warning-icon';
import { colors, cornerRadius, minimumTouchSize, spacing, textStyles } from '@/theme';

type CheckboxProps = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
};

/** A box to tick, announced to screen readers as a checkbox, with an error below like a text field. */
export function Checkbox({ label, checked, onChange, error }: CheckboxProps) {
  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityHint={error ?? undefined}
        aria-checked={checked}
        onPress={() => onChange(!checked)}
        style={styles.row}
      >
        <View
          style={[styles.box, checked ? styles.boxChecked : null, error ? styles.boxError : null]}
        >
          {checked ? <Text style={styles.tick}>✓</Text> : null}
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {error ? (
        <View style={styles.errorRow}>
          <WarningIcon size={16} />
          <Text accessibilityLiveRegion="polite" style={styles.error}>
            {error}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const BOX_SIZE = 24;

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.medium,
  },
  row: {
    minHeight: minimumTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.small,
  },
  box: {
    width: BOX_SIZE,
    height: BOX_SIZE,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: cornerRadius / 2,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: {
    borderColor: colors.link,
    backgroundColor: colors.link,
  },
  boxError: {
    borderColor: colors.error,
  },
  tick: {
    ...textStyles.captionStrong,
    color: colors.panel,
  },
  label: {
    ...textStyles.body,
    flex: 1,
    color: colors.text,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    marginTop: 4,
  },
  error: {
    ...textStyles.caption,
    flex: 1,
    color: colors.error,
  },
});
