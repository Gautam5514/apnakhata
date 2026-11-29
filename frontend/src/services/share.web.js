import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';

/** Web preview: print the statement from a hidden frame; "Save as PDF" in the dialog. */
export async function sharePdf(html) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(html);
  frame.contentDocument.close();
  setTimeout(() => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 60_000);
  }, 250);
}

export async function shareTextFile(content, filename, mimeType) {
  const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function shareMessage(message) {
  if (navigator.share) await navigator.share({ text: message });
  else await Clipboard.setStringAsync(message);
}

export async function pickTextFile() {
  const result = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
  if (result.canceled) return null;
  return result.assets[0].file.text();
}
