import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

const safeName = (name) => name.replace(/[^\p{L}\p{M}\p{N}._-]+/gu, '-').slice(0, 80);

export async function sharePdf(html, filename) {
  const { uri } = await Print.printToFileAsync({ html });
  const target = new File(Paths.cache, safeName(filename));
  if (target.exists) target.delete();
  await new File(uri).copy(target);
  await Sharing.shareAsync(target.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}

export async function shareTextFile(content, filename, mimeType) {
  const file = new File(Paths.cache, safeName(filename));
  if (file.exists) file.delete();
  file.create();
  await file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType });
}

export const shareMessage = (message) => Share.share({ message });

/** Returns the file's text, or null when the user cancels. */
export async function pickTextFile() {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  return new File(result.assets[0].uri).text();
}
