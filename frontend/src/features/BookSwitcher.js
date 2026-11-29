import { router } from 'expo-router';
import { Check, Plus, Store } from 'lucide-react-native';

import { useT } from '../i18n';
import { useSaveSettings } from '../store/settings';
import { Button, Card, ListRow } from '../ui/controls';
import { Sheet } from '../ui/Sheet';
import { useTheme } from '../ui/theme';

export function BookSwitcher({ visible, onClose, books, activeId }) {
  const { t } = useT();
  const { c } = useTheme();
  const save = useSaveSettings();
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title={t('yourBooks')}
      footer={
        <Button
          label={t('addBook')}
          icon={Plus}
          tone="soft"
          onPress={() => {
            onClose();
            router.push('/business?new=1');
          }}
        />
      }
    >
      <Card raised={false}>
        {books.map((book, index) => (
          <ListRow
            key={book.id}
            icon={Store}
            title={book.name}
            subtitle={book.phone}
            last={index === books.length - 1}
            right={book.id === activeId ? <Check size={20} color={c.primary} /> : null}
            onPress={() => {
              save({ activeBookId: book.id });
              onClose();
            }}
          />
        ))}
      </Card>
    </Sheet>
  );
}
