import { View } from 'react-native';

import { useMutation, useQuery } from '../db/client';
import { listDeleted, restoreParty, restoreTxn } from '../db/repos';
import { formatDate, toISODate } from '../domain/dates';
import { formatINR } from '../domain/money';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { showToast } from '../store/ui';
import { Button, Card, ListRow } from '../ui/controls';
import { EmptyState } from '../ui/EmptyState';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';

export default function Trash() {
  const { t, lang } = useT();
  const { book } = useBook();
  const mutate = useMutation();
  const { data, loading } = useQuery(
    (db) => (book ? listDeleted(db, book.id) : Promise.resolve({ txns: [], parties: [] })),
    [book?.id],
    { txns: [], parties: [] },
  );
  const when = (ms) => formatDate(toISODate(new Date(ms)), lang);
  const restore = async (operation, id) => {
    await mutate(operation, id);
    showToast(t('saved'));
  };
  const button = (onPress) => (
    <View>
      <Button label={t('restore')} tone="soft" height={44} onPress={onPress} />
    </View>
  );

  return (
    <Screen scroll header={<Header title={t('recentlyDeleted')} subtitle={book?.name} />}>
      {!loading && !data.txns.length && !data.parties.length ? <EmptyState kind="done" title={t('nothingDeleted')} /> : null}
      {data.parties.length ? (
        <>
          <T variant="label" color="text2">
            {t('parties')}
          </T>
          <Card raised={false}>
            {data.parties.map((p, index) => (
              <ListRow
                key={p.id}
                title={p.name}
                subtitle={when(p.deleted_at)}
                right={button(() => restore(restoreParty, p.id))}
                last={index === data.parties.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
      {data.txns.length ? (
        <>
          <T variant="label" color="text2">
            {t('entries')}
          </T>
          <Card raised={false}>
            {data.txns.map((txn, index) => (
              <ListRow
                key={txn.id}
                title={`${txn.party_name} · ${formatINR(txn.amount_paise)}`}
                subtitle={`${t(txn.direction === 'GAVE' ? 'gaveShort' : 'gotShort')} · ${formatDate(txn.entry_date, lang)}`}
                right={button(() => restore(restoreTxn, txn.id))}
                last={index === data.txns.length - 1}
              />
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
