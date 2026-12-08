import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';

export default function Login() {
  const theme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) Alert.alert('Error signing in', error.message);
    setBusy(false);
  }

  async function createAccount() {
    setBusy(true);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) Alert.alert('Error creating account', error.message);
    setBusy(false);
  }

  const inputStyle = [
    styles.input,
    { color: theme.text, backgroundColor: theme.backgroundElement },
  ];

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={[styles.heading, { color: theme.text }]}>Journal</Text>

        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          style={inputStyle}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password (min 6 characters)"
          placeholderTextColor={theme.textSecondary}
          secureTextEntry
          style={inputStyle}
        />

        <Button title="Sign in" onPress={signIn} disabled={busy} />
        <Button title="Create account" onPress={createAccount} variant="outline" disabled={busy} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', gap: 12 },
  heading: { fontSize: 32, fontWeight: 'bold', marginBottom: 12 },
  input: { borderRadius: 10, padding: 14, fontSize: 16 },
});