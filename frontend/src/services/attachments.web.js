/** Web preview keeps the photo inline as a data URL. */
import * as ImagePicker from 'expo-image-picker';

export const cameraAvailable = false;

export async function pickAttachment() {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5, base64: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (asset.uri.startsWith('data:')) return asset.uri;
  return `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`;
}

export const attachmentUri = (value) => value || null;

export async function deleteAllAttachments() {}
