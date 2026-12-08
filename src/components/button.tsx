import { Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'danger';
  disabled?: boolean;
};

export function Button({ title, onPress, variant = 'primary', disabled = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'outline' && styles.outline,
        variant === 'danger' && styles.danger,
        (pressed || disabled) && styles.dimmed,
      ]}>
      <Text style={[styles.text, variant === 'outline' && styles.outlineText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { padding: 14, borderRadius: 10, alignItems: 'center' },
  primary: { backgroundColor: '#2563eb' },
  outline: { borderWidth: 1, borderColor: '#2563eb' },
  danger: { backgroundColor: '#dc2626' },
  dimmed: { opacity: 0.6 },
  text: { color: 'white', fontSize: 16, fontWeight: '600' },
  outlineText: { color: '#2563eb' },
});