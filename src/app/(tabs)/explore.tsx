import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { Screen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';
import { getSignedUrls } from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import type { Entry } from '@/lib/types';

export default function EntriesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    const { data, error } = await supabase
      .from('entries')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    const rows: Entry[] = data;

    const paths: string[] = [];
    for (const row of rows) {
      if (row.image_path) paths.push(row.image_path);
    }
    const urls = await getSignedUrls(paths);

    setErrorMessage(null);
    setEntries(rows);
    setPhotoUrls(urls);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEntries().finally(() => setLoading(false));
    }, [loadEntries])
  );

  async function onRefresh() {
    setRefreshing(true);
    await loadEntries();
    setRefreshing(false);
  }

  if (loading) {
    return (
      <Screen>
        <View style={styles.centered}>
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <FlatList
        data={entries}
        keyExtractor={(entry) => String(entry.id)}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: theme.textSecondary }]}>
            No entries yet. Open the New tab to write one.
          </Text>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/entry/[id]', params: { id: String(item.id) } })
            }>
            <View style={[styles.card, { backgroundColor: theme.backgroundElement }]}>
              {item.image_path && photoUrls[item.image_path] ? (
                <Image source={{ uri: photoUrls[item.image_path] }} style={styles.thumb} />
              ) : null}
              <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
              {item.body ? (
                <Text numberOfLines={2} style={[styles.body, { color: theme.textSecondary }]}>
                  {item.body}
                </Text>
              ) : null}
              <Text style={[styles.date, { color: theme.textSecondary }]}>
                {new Date(item.created_at).toLocaleDateString()}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { color: '#dc2626', marginBottom: 8 },
  empty: { textAlign: 'center', marginTop: 32 },
  card: { borderRadius: 12, padding: 12, marginBottom: 12 },
  thumb: { width: '100%', height: 160, borderRadius: 8, marginBottom: 8 },
  title: { fontSize: 18, fontWeight: '600' },
  body: { marginTop: 4 },
  date: { fontSize: 12, marginTop: 8 },
});