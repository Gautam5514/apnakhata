import { BookUser, Mail, MapPin, Phone, User } from 'lucide-react-native';

import { useT } from '../i18n';
import { contactsAvailable, pickContact } from '../services/contacts';
import { showToast } from '../store/ui';
import { Field, IconButton, Segmented } from '../ui/controls';

/** Customer or supplier, name, phone, email and address. `values` and `set(patch)` come from the screen. */
export function PartyFields({ values, set, nameError, autoFocus }) {
  const { t } = useT();

  const fromContacts = async () => {
    try {
      const contact = await pickContact();
      if (contact) set({ name: contact.name || values.name, phone: contact.phone });
    } catch (error) {
      console.error(error);
      showToast(t('somethingWrong'), { tone: 'error' });
    }
  };

  return (
    <>
      <Segmented
        value={values.kind}
        onChange={(kind) => set({ kind })}
        options={[
          { value: 'CUSTOMER', label: t('customer') },
          { value: 'SUPPLIER', label: t('supplier') },
        ]}
      />
      <Field
        label={t('name')}
        icon={User}
        value={values.name}
        onChangeText={(name) => set({ name })}
        error={nameError}
        autoFocus={autoFocus}
        autoCapitalize="words"
        maxLength={60}
      />
      <Field
        label={t('phone')}
        hint={t('optional')}
        icon={Phone}
        value={values.phone}
        onChangeText={(phone) => set({ phone })}
        keyboardType="phone-pad"
        maxLength={18}
        right={contactsAvailable ? <IconButton icon={BookUser} label={t('fromContacts')} color="primary" onPress={fromContacts} /> : null}
      />
      <Field
        label={t('email')}
        hint={t('optional')}
        icon={Mail}
        value={values.email}
        onChangeText={(email) => set({ email })}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={120}
      />
      <Field
        label={t('address')}
        hint={t('optional')}
        icon={MapPin}
        value={values.address}
        onChangeText={(address) => set({ address })}
        maxLength={120}
      />
    </>
  );
}
