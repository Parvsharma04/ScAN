import { forwardRef } from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import { fontSize, radius, spacing, touch, useTheme } from '../theme';
import { AppText } from './AppText';

interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
}

/** Labelled text input with an optional error line underneath. */
export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, error, style, ...rest },
  ref,
) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrapper}>
      {label ? <AppText variant="secondary">{label}</AppText> : null}
      <TextInput
        ref={ref}
        accessibilityLabel={label ?? rest.placeholder}
        placeholderTextColor={colors.muted}
        maxFontSizeMultiplier={1.8}
        style={[
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <AppText variant="secondary" color="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  input: {
    minHeight: touch,
    borderWidth: 1,
    borderRadius: radius.row,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.body,
  },
});
