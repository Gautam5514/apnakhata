import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowDown, Copy, Info } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { useQuery } from '../../../db/client';
import { getParty } from '../../../db/repos';
import { isValidVpa, upiUri } from '../../../domain/links';
import { paiseToDecimal, parseRupees } from '../../../domain/money';
import { useBook } from '../../../features/useBook';
import { useT } from '../../../i18n';
import { showToast } from '../../../store/ui';
import { Button, Card, Field, IconButton } from '../../../ui/controls';
import { EmptyState } from '../../../ui/EmptyState';
import { Money } from '../../../ui/Money';
import { Header, Screen } from '../../../ui/Screen';
import { T } from '../../../ui/Text';
import { radius, space, useTheme } from '../../../ui/theme';

export default function UpiQr() {
  const { id } = useLocalSearchParams();
  const { t } = useT();
  const { books } = useBook();
  const { data: party } = useQuery((db) => getParty(db, id), [id], null);
  const book = books.find((b) => b.id === party?.business_id);
  if (!party || !book) return <Screen header={<Header title={t('collectByUpi')} />} />;
  if (!isValidVpa(book.upi_vpa)) {
    return (
      <Screen header={<Header title={t('collectByUpi')} subtitle={party.name} />}>
        <EmptyState title={t('upiMissing')} actionLabel={t('addUpi')} onAction={() => router.push('/business')} />
      </Screen>
    );
  }
  return <Code party={party} book={book} />;
}

function Code({ party, book }) {
  const { c } = useTheme();
  const { t } = useT();
  const [amount, setAmount] = useState(party.balance_paise > 0 ? paiseToDecimal(party.balance_paise).replace(/\.00$/, '') : '');
  const paise = parseRupees(amount) || 0;
  const uri = upiUri({ vpa: book.upi_vpa, name: book.name, amountPaise: paise, note: party.name });

  return (
    <Screen
      scroll
      header={<Header title={t('collectByUpi')} subtitle={party.name} />}
      footer={
        <Button
          label={t('recordReceived')}
          icon={ArrowDown}
          tone="got"
          onPress={() => router.push({ pathname: '/entry/new', params: { partyId: party.id, direction: 'GOT', amount: paise } })}
        />
      }
    >
      <Field
        label={t('amountOptional')}
        placeholder="₹ 0"
        value={amount}
        onChangeText={(v) => setAmount(v.replace(/[^\d.]/g, ''))}
        keyboardType="decimal-pad"
        maxLength={12}
      />
      <Card style={{ alignItems: 'center', padding: space.xl, gap: space.md }}>
        <T variant="titleM" center>
          {book.name}
        </T>
        {/* QR stays dark-on-white in both themes so scanners can read it. */}
        <View style={{ padding: space.lg, backgroundColor: '#FFFFFF', borderRadius: radius.md }} accessibilityLabel="UPI QR code">
          <QRCode value={uri} size={208} color="#1B1A22" backgroundColor="#FFFFFF" />
        </View>
        {paise > 0 ? <Money paise={paise} variant="headline" /> : null}
        <T variant="bodyS" color="text2" center>
          {t('scanToPay', { name: book.name })}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface2, borderRadius: radius.full, paddingLeft: space.lg, maxWidth: '100%' }}>
          <T variant="label" numberOfLines={1} style={{ flexShrink: 1 }} selectable>
            {book.upi_vpa}
          </T>
          <IconButton
            icon={Copy}
            label={t('copy')}
            color="primary"
            onPress={async () => {
              await Clipboard.setStringAsync(book.upi_vpa);
              showToast(t('copied'));
            }}
          />
        </View>
      </Card>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Info size={18} color={c.accent} />
        <T variant="bodyS" color="text2" style={{ flex: 1 }}>
          {t('upiNote')}
        </T>
      </View>
    </Screen>
  );
}
