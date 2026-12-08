import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';

export default function HomeScreen() {
  const theme = useTheme();
  const { session } = useAuth();

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Error signing out', error.message);
  }

  return (
    <Screen>
      <View style={styles.content}>
        <Text style={[styles.heading, { color: theme.text }]}>Welcome back</Text>
        <Text style={{ color: theme.textSecondary }}>Signed in as {session?.user.email}</Text>
        <Button title="Sign out" onPress={signOut} variant="danger" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', gap: 12 },
  heading: { fontSize: 28, fontWeight: 'bold' },
});