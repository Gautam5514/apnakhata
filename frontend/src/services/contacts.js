import { Contact, ContactField } from 'expo-contacts';

export const contactsAvailable = true;

const read = async () => {
  const contact = await Contact.presentPicker();
  if (!contact) return null;
  const details = await contact.getDetails([ContactField.GivenName, ContactField.FamilyName, ContactField.Phones]);
  return {
    name: [details.givenName, details.familyName].filter(Boolean).join(' '),
    phone: details.phones?.[0]?.number || '',
  };
};

export async function pickContact() {
  try {
    return await read();
  } catch {
    const permission = await Contact.requestPermissionsAsync();
    return permission.granted ? read() : null;
  }
}
