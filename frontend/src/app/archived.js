import { router } from 'expo-router';

import { useMutation, useQuery } from '../db/client';
import { listParties, setArchived } from '../db/repos';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { showToast } from '../store/ui';
import { Button, Card, ListRow } from '../ui/controls';
import { EmptyState } from '../ui/EmptyState';
import { Header, Screen } from '../ui/Screen';

export default function Archived() {
  const { t } = useT();
  const { book } = useBook();
  const mutate = useMutation();
  const { data, loading } = useQuery(
    (db) => (book ? listParties(db, book.id, null, { archived: true }) : Promise.resolve([])),
    [book?.id],
    [],
  );

  return (
    <Screen scroll header={<Header title={t('archivedParties')} subtitle={book?.name} />}>
      {!loading && !data.length ? <EmptyState kind="done" title={t('nothingDeleted')} /> : null}
      {data.length ? (
        <Card raised={false}>
          {data.map((p, index) => (
            <ListRow
              key={p.id}
              title={p.name}
              subtitle={t(p.kind === 'SUPPLIER' ? 'supplier' : 'customer')}
              onPress={() => router.push(`/party/${p.id}`)}
              right={
                <Button
                  label={t('unarchive')}
                  tone="soft"
                  height={44}
                  onPress={async () => {
                    await mutate(setArchived, p.id, false);
                    showToast(t('saved'));
                  }}
                />
              }
              last={index === data.length - 1}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
