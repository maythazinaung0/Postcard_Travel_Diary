import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useTheme } from '@/hooks/use-theme';
import {
  deletePhoto,
  getSignedUrls,
  pickPhoto,
  uploadPhoto,
  type Photo,
} from '@/lib/photos';
import { supabase } from '@/lib/supabase';
import type { Entry } from '@/lib/types';

export default function EntryDetail() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [entry, setEntry] = useState<Entry | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftPhoto, setDraftPhoto] = useState<Photo | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function loadEntry() {
      const { data, error } = await supabase
        .from('entries')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        setErrorMessage(error.message);
        setLoading(false);
        return;
      }

      setEntry(data);
      setLoading(false);

      if (data.image_path) {
        const urls = await getSignedUrls([data.image_path]);
        setPhotoUrl(urls[data.image_path] ?? null);
      }
    }

    loadEntry();
  }, [id]);

  function startEditing() {
    if (!entry) return;
    setDraftTitle(entry.title);
    setDraftBody(entry.body ?? '');
    setDraftPhoto(null);
    setRemovePhoto(false);
    setEditing(true);
  }

  async function choosePhoto() {
    const picked = await pickPhoto();
    if (picked) {
      setDraftPhoto(picked);
      setRemovePhoto(false);
    }
  }

  function removeCurrentPhoto() {
    setDraftPhoto(null);
    setRemovePhoto(true);
  }

  async function saveChanges() {
    if (!draftTitle.trim()) {
      Alert.alert('Title cannot be empty');
      return;
    }
    if (!entry) return;

    setBusy(true);
    try {
      // 1. Upload the new photo first (if one was picked)
      let newPath: string | null = null;
      if (draftPhoto) {
        const upload = await uploadPhoto(entry.user_id, draftPhoto.base64, draftPhoto.mimeType);
        if (upload.error) {
          Alert.alert('Error uploading photo', upload.error);
          return;
        }
        newPath = upload.path;
      }

      // 2. Decide which path the row should hold afterwards
      let finalPath = entry.image_path;
      if (newPath) {
        finalPath = newPath;
      } else if (removePhoto) {
        finalPath = null;
      }

      // 3. Update the row
      const { data, error } = await supabase
        .from('entries')
        .update({
          title: draftTitle.trim(),
          body: draftBody.trim() || null,
          image_path: finalPath,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (newPath) await deletePhoto(newPath);
        Alert.alert('Error saving changes', error.message);
        return;
      }

      // 4. Only now delete the old file, since nothing points at it anymore
      if (entry.image_path && entry.image_path !== finalPath) {
        await deletePhoto(entry.image_path);
      }

      setEntry(data);
      if (draftPhoto) {
        setPhotoUrl(draftPhoto.uri);
      } else if (removePhoto) {
        setPhotoUrl(null);
      }
      setEditing(false);
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Delete this entry?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: deleteEntry },
    ]);
  }

  async function deleteEntry() {
    setBusy(true);
    const { error } = await supabase.from('entries').delete().eq('id', id);
    setBusy(false);

    if (error) {
      Alert.alert('Error deleting entry', error.message);
      return;
    }

    if (entry?.image_path) {
      await deletePhoto(entry.image_path);
    }

    router.back();
  }

  if (loading) {
    return (
      <Screen hasHeader>
        <View style={styles.centered}>
          <ActivityIndicator />
        </View>
      </Screen>
    );
  }

  if (errorMessage || !entry) {
    return (
      <Screen hasHeader>
        <Text style={styles.error}>{errorMessage ?? 'Entry not found'}</Text>
      </Screen>
    );
  }

  const inputStyle = [
    styles.input,
    { color: theme.text, backgroundColor: theme.backgroundElement },
  ];

  if (editing) {
    // What the edit form should show right now, worked out from the state above
    const editPhotoUri = draftPhoto ? draftPhoto.uri : removePhoto ? null : photoUrl;

    return (
      <Screen hasHeader>
        <KeyboardAvoidingView style={styles.flex} behavior="padding">
          <ScrollView keyboardShouldPersistTaps="handled">
            <TextInput
              value={draftTitle}
              onChangeText={setDraftTitle}
              placeholder="Title"
              placeholderTextColor={theme.textSecondary}
              style={inputStyle}
            />
            <TextInput
              value={draftBody}
              onChangeText={setDraftBody}
              placeholder="Body"
              placeholderTextColor={theme.textSecondary}
              multiline
              style={[inputStyle, styles.bodyInput]}
            />

            {editPhotoUri ? <Image source={{ uri: editPhotoUri }} style={styles.photo} /> : null}

            <View style={styles.buttons}>
              <Button
                title={editPhotoUri ? 'Change photo' : 'Add photo'}
                onPress={choosePhoto}
                variant="outline"
                disabled={busy}
              />
              {editPhotoUri ? (
                <Button
                  title="Remove photo"
                  onPress={removeCurrentPhoto}
                  variant="outline"
                  disabled={busy}
                />
              ) : null}
              <Button
                title={busy ? 'Saving...' : 'Save changes'}
                onPress={saveChanges}
                disabled={busy}
              />
              <Button
                title="Cancel"
                onPress={() => setEditing(false)}
                variant="outline"
                disabled={busy}
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Screen>
    );
  }

  return (
    <Screen hasHeader>
      <ScrollView>
        <Text style={[styles.title, { color: theme.text }]}>{entry.title}</Text>
        <Text style={[styles.date, { color: theme.textSecondary }]}>
          {new Date(entry.created_at).toLocaleString()}
        </Text>

        {photoUrl ? <Image source={{ uri: photoUrl }} style={styles.photo} /> : null}

        {entry.body ? (
          <Text style={[styles.body, { color: theme.text }]}>{entry.body}</Text>
        ) : null}

        <View style={styles.buttons}>
          <Button title="Edit" onPress={startEditing} variant="outline" disabled={busy} />
          <Button title="Delete" onPress={confirmDelete} variant="danger" disabled={busy} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  error: { color: '#dc2626' },
  title: { fontSize: 26, fontWeight: 'bold' },
  date: { fontSize: 13, marginTop: 4, marginBottom: 16 },
  photo: { width: '100%', height: 240, borderRadius: 10, marginBottom: 16 },
  body: { fontSize: 16, lineHeight: 24 },
  input: { borderRadius: 10, padding: 14, fontSize: 16, marginBottom: 12 },
  bodyInput: { minHeight: 140, textAlignVertical: 'top' },
  buttons: { gap: 12, marginTop: 24 },
});