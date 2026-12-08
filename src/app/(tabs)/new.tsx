import { useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { useAuth } from '@/context/auth';
import { useTheme } from '@/hooks/use-theme';
import { deletePhoto, pickPhoto, uploadPhoto, type Photo } from '@/lib/photos';
import { supabase } from '@/lib/supabase';

export default function NewEntry() {
  const theme = useTheme();
  const router = useRouter();
  const { session } = useAuth();
  const bodyRef = useRef<TextInput>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);

async function choosePhoto() {
  const picked = await pickPhoto();
  if (picked) setPhoto(picked);
}

  async function saveEntry() {
    if (!title.trim()) {
      Alert.alert('Title cannot be empty');
      return;
    }
    if (!session) return;

    setBusy(true);
    try {
      let imagePath: string | null = null;

      if (photo) {
        const upload = await uploadPhoto(session.user.id, photo.base64, photo.mimeType);
        if (upload.error) {
          Alert.alert('Error uploading photo', upload.error);
          return;
        }
        imagePath = upload.path;
      }

      const { error } = await supabase.from('entries').insert({
        title: title.trim(),
        body: body.trim() || null,
        image_path: imagePath,
      });

      if (error) {
        if (imagePath) await deletePhoto(imagePath);
        Alert.alert('Error saving entry', error.message);
        return;
      }

      setTitle('');
      setBody('');
      setPhoto(null);
      router.navigate('/explore');
    } finally {
      setBusy(false);
    }
  }

  const inputStyle = [
    styles.input,
    { color: theme.text, backgroundColor: theme.backgroundElement },
  ];

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView keyboardShouldPersistTaps="handled">
          <Text style={[styles.heading, { color: theme.text }]}>New entry</Text>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={theme.textSecondary}
            returnKeyType="next"
            onSubmitEditing={() => bodyRef.current?.focus()}
            style={inputStyle}
          />
          <TextInput
            ref={bodyRef}
            value={body}
            onChangeText={setBody}
            placeholder="What happened today?"
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[inputStyle, styles.bodyInput]}
          />

          {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : null}

          <View style={styles.actions}>
            <Button
              title={photo ? 'Change photo' : 'Add photo'}
              onPress={choosePhoto}
              variant="outline"
              disabled={busy}
            />
            {photo ? (
              <Button
                title="Remove photo"
                onPress={() => setPhoto(null)}
                variant="outline"
                disabled={busy}
              />
            ) : null}
            <Button
              title={busy ? 'Saving...' : 'Save entry'}
              onPress={saveEntry}
              disabled={busy}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  heading: { fontSize: 28, fontWeight: 'bold', marginBottom: 16 },
  input: { borderRadius: 10, padding: 14, fontSize: 16, marginBottom: 12 },
  bodyInput: { minHeight: 140, textAlignVertical: 'top' },
  preview: { width: '100%', height: 200, borderRadius: 10, marginBottom: 12 },
  actions: { gap: 12 },
});