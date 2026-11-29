/** Bill photos are copied into permanent storage; the database keeps only the file name. */
import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const folder = () => new Directory(Paths.document, 'attachments');

export const cameraAvailable = true;

export async function pickAttachment(source) {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
  }
  const launch = source === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await launch({ mediaTypes: ['images'], quality: 0.5 });
  if (result.canceled) return null;

  const asset = result.assets[0];
  const extension = /\.(\w{2,5})$/.exec(asset.uri)?.[1] || 'jpg';
  const directory = folder();
  if (!directory.exists) directory.create({ intermediates: true });
  const name = `${Crypto.randomUUID()}.${extension}`;
  await new File(asset.uri).copy(new File(directory, name));
  return name;
}

export const attachmentUri = (name) => (name ? new File(folder(), name).uri : null);

export async function deleteAllAttachments() {
  const directory = folder();
  if (directory.exists) directory.delete();
}
