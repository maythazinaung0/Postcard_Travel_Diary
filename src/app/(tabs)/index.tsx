import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { supabase } from '@/lib/supabase';
import type { Entry } from '@/lib/types';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { session } = useAuth();

  const [total, setTotal] = useState(0);
  const [latest, setLatest] = useState<Entry | null>(null);

  useFocusEffect(
    useCallback(() => {
      async function loadSummary() {
        const { data, count, error } = await supabase
          .from('entries')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false })
          .limit(1);

        if (error) return;

        setTotal(count ?? 0);
        setLatest(data.length > 0 ? data[0] : null);
      }

      loadSummary();
    }, [])
  );

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Error signing out', error.message);
  }

  const email = session?.user.email ?? '';
  const name = email.split('@')[0];

  let summary = `${total} entries so far`;
  if (total === 0) summary = 'No entries yet. Write your first one!';
  if (total === 1) summary = '1 entry so far';

  return (
    <Screen>
      <Text style={[styles.heading, { color: theme.text }]}>
        {greeting()}, {name}
      </Text>
      <Text style={[styles.summary, { color: theme.textSecondary }]}>{summary}</Text>

      {latest ? (
        <Pressable
          onPress={() =>
            router.push({ pathname: '/entry/[id]', params: { id: String(latest.id) } })
          }>
          <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>Latest entry</Text>
            <Text style={[styles.title, { color: theme.text }]}>{latest.title}</Text>
            {latest.body ? (
              <Text numberOfLines={2} style={{ color: theme.textSecondary }}>
                {latest.body}
              </Text>
            ) : null}
            <Text style={[styles.date, { color: theme.textSecondary }]}>
              {new Date(latest.created_at).toLocaleDateString()}
            </Text>
          </View>
        </Pressable>
      ) : null}

      <Button title="Write a new entry" onPress={() => router.navigate('/new')} />

      <View style={styles.spacer} />

      <Text style={[styles.email, { color: theme.textSecondary }]}>Signed in as {email}</Text>
      <Button title="Sign out" onPress={signOut} variant="outline" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 28, fontWeight: 'bold' },
  summary: { marginTop: 4, marginBottom: 24 },
  card: { borderRadius: 12, padding: 14, marginBottom: 16, gap: 4 },
  label: { fontSize: 12, textTransform: 'uppercase' },
  title: { fontSize: 20, fontWeight: '600' },
  date: { fontSize: 12, marginTop: 4 },
  spacer: { flex: 1 },
  email: { textAlign: 'center', marginBottom: 12 },
});