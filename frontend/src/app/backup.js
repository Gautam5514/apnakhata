import { Download, ShieldAlert, Upload } from 'lucide-react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { useMutation } from '../db/client';
import { exportBackup, restoreBackup } from '../db/maintenance';
import { parseBackup } from '../domain/backup';
import { formatDate, formatTime, toISODate } from '../domain/dates';
import { signOut } from '../features/sync';
import { useT } from '../i18n';
import { pickTextFile, shareTextFile } from '../services/share';
import { useSaveSettings, useSettings } from '../store/settings';
import { confirmAction, showToast } from '../store/ui';
import { Button, Card } from '../ui/controls';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { space, useTheme } from '../ui/theme';

export default function Backup() {
  const { c } = useTheme();
  const { t, lang } = useT();
  const db = useSQLiteContext();
  const mutate = useMutation();
  const save = useSaveSettings();
  const lastBackupAt = useSettings((s) => s.lastBackupAt);
  const [busy, setBusy] = useState(false);

  const run = async (task) => {
    setBusy(true);
    try {
      await task();
    } catch (error) {
      console.error(error);
      const known = String(error.message).startsWith('backup');
      showToast(t(known ? error.message : 'somethingWrong'), { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const doExport = () =>
    run(async () => {
      const text = await exportBackup(db);
      await shareTextFile(text, `saakh-backup-${toISODate()}.json`, 'application/json');
      await save({ lastBackupAt: Date.now() });
      showToast(t('backupDone'));
    });

  const doImport = () =>
    run(async () => {
      const text = await pickTextFile();
      if (!text) return;
      parseBackup(text); // fail early, before asking to replace anything
      const signedIn = Boolean(useSettings.getState().account);
      const ok = await confirmAction({
        title: t('restoreTitle'),
        message: t(signedIn ? 'restoreBodyCloud' : 'restoreBody'),
        confirmLabel: t('restore'),
        danger: true,
      });
      if (!ok) return;
      // Signed out first, so nothing syncs while the ledger is being replaced.
      if (signedIn) await signOut(db);
      const bookId = await mutate(restoreBackup, text);
      await save({ activeBookId: bookId, syncCursor: 0 });
      showToast(t('restored'));
    });

  return (
    <Screen
      scroll
      header={<Header title={t('backup')} />}
      footer={
        <View style={{ gap: space.sm }}>
          <Button label={t('exportBackup')} icon={Download} onPress={doExport} disabled={busy} />
          <Button label={t('importBackup')} icon={Upload} tone="outline" onPress={doImport} disabled={busy} />
        </View>
      }
    >
      <Card style={{ padding: space.xl, gap: space.sm }}>
        <T variant="titleM" color={lastBackupAt ? 'text' : 'error'}>
          {lastBackupAt
            ? t('lastBackup', { date: `${formatDate(toISODate(new Date(lastBackupAt)), lang)}, ${formatTime(lastBackupAt)}` })
            : t('neverBackedUp')}
        </T>
        <T color="text2">{t('backupIntro')}</T>
      </Card>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <ShieldAlert size={20} color={c.accent} />
        <T variant="bodyS" color="text2" style={{ flex: 1 }}>
          {t('backupNoPhotos')}
        </T>
      </View>
    </Screen>
  );
}
