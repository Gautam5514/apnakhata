import * as Linking from 'expo-linking';
import * as SMS from 'expo-sms';
import { Platform } from 'react-native';

import { whatsappUrl } from '../domain/links';

export async function openWhatsApp(phone, text) {
  await Linking.openURL(whatsappUrl(phone, text));
}

/** Opens the composer; the user presses send, so delivery is never assumed. */
export async function openSms(phone, text) {
  if (Platform.OS !== 'web' && (await SMS.isAvailableAsync())) {
    await SMS.sendSMSAsync([phone], text);
    return;
  }
  await Linking.openURL(`sms:${phone}?body=${encodeURIComponent(text)}`);
}

export const callNumber = (phone) => Linking.openURL(`tel:${String(phone).replace(/[^\d+]/g, '')}`);
