import { decode } from 'base64-arraybuffer';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';

const BUCKET = 'photos';
const ONE_HOUR = 60 * 60; // seconds

export type Photo = { uri: string; base64: string; mimeType: string };

// Opens the gallery. Returns null if the user cancels or the photo can't be read.
export async function pickPhoto(): Promise<Photo | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    base64: true,
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  if (!asset.base64) {
    Alert.alert('Could not read the photo');
    return null;
  }

  return {
    uri: asset.uri,
    base64: asset.base64,
    mimeType: asset.mimeType ?? 'image/jpeg',
  };
}

export async function uploadPhoto(
  userId: string,
  base64: string,
  mimeType: string
): Promise<{ path: string | null; error: string | null }> {
  const extension = mimeType === 'image/png' ? 'png' : 'jpg';
  const path = `${userId}/${Date.now()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, decode(base64), { contentType: mimeType });

  if (error) {
    return { path: null, error: error.message };
  }
  return { path, error: null };
}

export async function deletePhoto(path: string) {
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function getSignedUrls(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(paths, ONE_HOUR);

  if (error || !data) return {};

  const urls: Record<string, string> = {};
  for (const item of data) {
    if (item.path && item.signedUrl) {
      urls[item.path] = item.signedUrl;
    }
  }
  return urls;
}