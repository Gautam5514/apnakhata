import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Archive, Bell, ChartColumn, ChevronDown, Cloud, HardDriveDownload, Info, Languages, Lock, Palette, RotateCcw, Store, Trash2, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation } from '../../db/client';
import { eraseAll } from '../../db/maintenance';
import { formatDate, toISODate } from '../../domain/dates';
import { personLabel } from '../../domain/googleAuth';
import { BookSwitcher } from '../../features/BookSwitcher';
import { useBook } from '../../features/useBook';
import { LANGUAGES, useT } from '../../i18n';
import { deleteAllAttachments } from '../../services/attachments';
import { clearPin } from '../../services/lock';
import { cancelAllReminders } from '../../services/notifications';
import { clearSession } from '../../services/tokenStore';
import { defaults, useSaveSettings, useSettings } from '../../store/settings';
import { confirmAction, showToast, useUi } from '../../store/ui';
import { Avatar } from '../../ui/Avatar';
import { Card, ListRow, Segmented, Tap } from '../../ui/controls';
import { Header, Screen } from '../../ui/Screen';
import { Sheet } from '../../ui/Sheet';
import { T } from '../../ui/Text';
import { space, useTheme } from '../../ui/theme';

export default function More() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const { books, book } = useBook();
  const mutate = useMutation();
  const db = useSQLiteContext();
  const save = useSaveSettings();
  const theme = useSettings((s) => s.theme);
  const lastBackupAt = useSettings((s) => s.lastBackupAt);
  const hasPin = useUi((s) => s.hasPin);
  const account = useSettings((s) => s.account);
  const [switching, setSwitching] = useState(false);
  const [sheet, setSheet] = useState(null);

  const themes = [
    { value: 'system', label: t('themeSystem') },
    { value: 'light', label: t('themeLight') },
    { value: 'dark', label: t('themeDark') },
  ];

  const erase = async () => {
    const ok = await confirmAction({
      title: t('eraseTitle'),
      message: t('eraseBody'),
      confirmLabel: t('delete'),
      danger: true,
      requireText: 'ERASE',
    });
    if (!ok) return;
    const language = useSettings.getState().language;
    await mutate(eraseAll);
    // Rebuild the file so erased rows do not linger in free pages or the log.
    // Best effort: the rows are already gone if the database is busy.
    await db.execAsync('VACUUM; PRAGMA wal_checkpoint(TRUNCATE);').catch((error) => console.warn(error));
    await Promise.all([deleteAllAttachments(), clearPin(), cancelAllReminders(), clearSession()]);
    useUi.setState({ hasPin: false });
    useSettings.setState({ ...defaults(), language });
    showToast(t('erased'));
  };

  return (
    <Screen scroll header={<Header title={t('more')} onBack={null} />}>
      <Card>
        <Tap onPress={() => setSwitching(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
          <Avatar name={book?.name} size={52} />
          <View style={{ flex: 1 }}>
            <T variant="titleL" numberOfLines={1}>
              {book?.name}
            </T>
            <T variant="caption" color="text3">
              {book?.phone || t('yourBooks')}
            </T>
          </View>
          <ChevronDown size={22} color={c.text2} />
        </Tap>
      </Card>

      <Card raised={false}>
        <ListRow icon={Store} title={t('businessProfile')} subtitle={book?.upi_vpa || t('upiLabel')} onPress={() => router.push('/business')} />
        <ListRow icon={Wallet} title={t('cashbook')} onPress={() => router.push('/cashbook')} />
        <ListRow icon={ChartColumn} title={t('reports')} onPress={() => router.push('/report')} />
        <ListRow icon={Bell} title={t('reminders')} onPress={() => router.push('/reminders')} />
        <ListRow icon={Archive} title={t('archivedParties')} onPress={() => router.push('/archived')} />
        <ListRow icon={RotateCcw} title={t('recentlyDeleted')} onPress={() => router.push('/trash')} last />
      </Card>

      <Card raised={false}>
        <ListRow icon={Languages} title={t('language')} value={LANGUAGES.find((l) => l.code === lang)?.label} onPress={() => setSheet('language')} />
        <ListRow icon={Palette} title={t('appearance')} value={themes.find((o) => o.value === theme)?.label} onPress={() => setSheet('theme')} />
        <ListRow icon={Lock} title={t('appLock')} value={t(hasPin ? 'appLockOn' : 'appLockOff')} onPress={() => router.push('/security')} />
        <ListRow
          icon={Cloud}
          title={t('cloudSync')}
          subtitle={account ? personLabel(account) : t('cloudOff')}
          onPress={() => router.push('/account')}
        />
        <ListRow
          icon={HardDriveDownload}
          title={t('backup')}
          subtitle={lastBackupAt ? t('lastBackup', { date: formatDate(toISODate(new Date(lastBackupAt)), lang) }) : t('neverBackedUp')}
          onPress={() => router.push('/backup')}
          last
        />
      </Card>

      <Card raised={false}>
        <ListRow icon={Info} title={t('about')} onPress={() => setSheet('about')} />
        <ListRow icon={Trash2} title={t('eraseAll')} danger onPress={erase} last />
      </Card>

      <BookSwitcher visible={switching} onClose={() => setSwitching(false)} books={books} activeId={book?.id} />
      <Sheet visible={sheet === 'language'} onClose={() => setSheet(null)} title={t('language')}>
        <Segmented
          value={lang}
          onChange={(language) => save({ language })}
          options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))}
        />
      </Sheet>
      <Sheet visible={sheet === 'theme'} onClose={() => setSheet(null)} title={t('appearance')}>
        <Segmented value={theme} onChange={(value) => save({ theme: value })} options={themes} />
      </Sheet>
      <Sheet visible={sheet === 'about'} onClose={() => setSheet(null)} title={t('appName')}>
        <T color="text2">{t('aboutBody')}</T>
      </Sheet>
    </Screen>
  );
}
