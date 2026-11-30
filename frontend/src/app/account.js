import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Check, CloudUpload, KeyRound, LogOut, Phone, Server, Trash2, UserPlus, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { formatDate, formatTime, toISODate } from '../domain/dates';
import { personLabel } from '../domain/googleAuth';
import { normaliseServerUrl } from '../domain/sync';
import { authed, deleteCloudAccount, requestCode, signIn, signInWithGoogle, signOut, syncNow, useSyncStatus } from '../features/sync';
import { useBook } from '../features/useBook';
import { useT } from '../i18n';
import { ApiError, DEFAULT_SERVER } from '../services/api';
import { askGoogle, googleAvailable, takeGoogleReply } from '../services/googleAuth';
import { useSettings } from '../store/settings';
import { confirmAction, showToast } from '../store/ui';
import { Button, Card, Field, IconButton, ListRow, Segmented } from '../ui/controls';
import { GoogleMark } from '../ui/GoogleMark';
import { Logo } from '../ui/Logo';
import { Header, Screen } from '../ui/Screen';
import { T } from '../ui/Text';
import { radius, space, useTheme } from '../ui/theme';

const ERRORS = {
  offline: 'errOffline', unauthorized: 'errSignedOut', invalid_code: 'errCode', otp_cooldown: 'errWait',
  otp_limit: 'errWait', invalid_google: 'errGoogle', google_failed: 'errGoogle', google_unavailable: 'errGoogle', google_off: 'errGoogleOff', incomplete: 'errIncomplete', rate_limited: 'errWait', sms_failed: 'errSms', bad_request: 'errCheck', forbidden: 'errForbidden',
};

/** Runs a server action and explains failures in the user's language. */
function useAction() {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (task) => {
      setBusy(true);
      try {
        await task();
      } catch (error) {
        console.warn(error);
        showToast(t(ERRORS[error.code] || 'somethingWrong'), { tone: 'error' });
      } finally {
        setBusy(false);
      }
    },
    [t],
  );
  return [busy, run];
}

export default function Account() {
  const account = useSettings((s) => s.account);
  return account ? <SignedIn account={account} /> : <SignIn />;
}

function SignIn() {
  const { t } = useT();
  const db = useSQLiteContext();
  const [busy, run] = useAction();
  const [server, setServer] = useState(useSettings.getState().apiUrl || DEFAULT_SERVER);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const url = normaliseServerUrl(server);

  const send = () =>
    run(async () => {
      const reply = await requestCode(url, phone);
      setSent(true);
      // Only a local development server ever returns the code.
      if (reply.devCode) setCode(reply.devCode);
      showToast(t('codeSent'));
    });

  // Null means the person closed the browser, which needs no message.
  const google = () =>
    run(async () => {
      const idToken = await askGoogle(url);
      if (idToken) await signInWithGoogle(db, url, idToken);
    });

  // The web build comes back from Google as a fresh page load; finish that sign-in once.
  useEffect(() => {
    const reply = takeGoogleReply();
    if (!reply) return;
    // The router restores the address it started with; replace it so the token does not stay in the address bar.
    router.replace('/account');
    const back = normaliseServerUrl(reply.server);
    run(async () => {
      if (!reply.idToken || !back) throw new ApiError(0, 'google_failed');
      await signInWithGoogle(db, back, reply.idToken);
    });
  }, [db, run]);

  return (
    <Screen
      scroll
      header={<Header title={t('cloudSync')} />}
      footer={
        sent ? (
          <Button label={t('signIn')} disabled={busy || code.length !== 6} onPress={() => run(() => signIn(db, url, phone, code))} />
        ) : (
          <Button label={t('sendCode')} disabled={busy || !url || phone.replace(/\D/g, '').length < 10} onPress={send} />
        )
      }
    >
      <SignInHero />
      <Field
        label={t('serverAddress')}
        icon={Server}
        value={server}
        onChangeText={(v) => {
          setServer(v);
          setSent(false);
        }}
        error={server && !url ? t('serverInvalid') : ''}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {googleAvailable ? (
        <>
          <Button label={t('continueWithGoogle')} icon={GoogleMark} tone="outline" disabled={busy || !url} onPress={google} />
          <T variant="bodyS" color="text2" center>
            {t('orUsePhone')}
          </T>
        </>
      ) : null}
      <Field
        label={t('phone')}
        icon={Phone}
        value={phone}
        onChangeText={(v) => {
          setPhone(v);
          setSent(false);
        }}
        keyboardType="phone-pad"
        maxLength={18}
      />
      {sent ? (
        <>
          <Field
            label={t('loginCode')}
            icon={KeyRound}
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={6}
          />
          <Button label={t('resendCode')} tone="ghost" disabled={busy} onPress={send} />
        </>
      ) : null}
    </Screen>
  );
}

/** Says what signing in gives, before asking for anything. */
function SignInHero() {
  const { t } = useT();
  const { c } = useTheme();
  return (
    <LinearGradient colors={[c.heroStart, c.heroEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radius.xl, padding: space.xl, gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Logo size={52} onDark />
        <T variant="titleM" color="onHero" style={{ flex: 1 }}>
          {t('cloudHeadline')}
        </T>
      </View>
      <View style={{ gap: space.xs }}>
        {['cloudPerkBackup', 'cloudPerkPhones', 'cloudPerkStaff'].map((key) => (
          <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <Check size={16} color="#F2B544" strokeWidth={3} />
            <T variant="bodyS" color="onHero" style={{ flex: 1 }}>
              {t(key)}
            </T>
          </View>
        ))}
      </View>
      <T variant="caption" color="onHero" style={{ opacity: 0.75 }}>
        {t('cloudOptional')}
      </T>
    </LinearGradient>
  );
}

function SignedIn({ account }) {
  const { t, lang } = useT();
  const db = useSQLiteContext();
  const [busy, run] = useAction();
  const { running, error, refused, overruled } = useSyncStatus();
  const lastSyncAt = useSettings((s) => s.lastSyncAt);

  const status = running
    ? t('syncing')
    : error
      ? t(ERRORS[error] || 'somethingWrong')
      : lastSyncAt
        ? t('lastSync', { date: `${formatDate(toISODate(new Date(lastSyncAt)), lang)}, ${formatTime(lastSyncAt)}` })
        : t('notSynced');

  const remove = async () => {
    const ok = await confirmAction({
      title: t('deleteCloudTitle'),
      message: t('deleteCloudBody'),
      confirmLabel: t('delete'),
      danger: true,
      requireText: 'DELETE',
    });
    if (ok) run(() => deleteCloudAccount(db));
  };

  return (
    <Screen
      scroll
      header={<Header title={t('cloudSync')} subtitle={personLabel(account)} />}
      footer={<Button label={t('syncNow')} icon={CloudUpload} disabled={busy || running} onPress={() => run(() => syncNow(db))} />}
    >
      <Card style={{ padding: space.xl, gap: space.xs }}>
        <T variant="titleM" color={error ? 'error' : 'text'} accessibilityLiveRegion="polite">
          {status}
        </T>
        {refused.length ? (
          <>
            <T color="error">{t('syncRefused', { count: refused.length })}</T>
            {refused.slice(0, 4).map((row) => (
              <T key={row.id} variant="caption" color="error">
                {[t(`entity_${row.entity}`), row.name, t(`reason_${row.reason}`)].filter(Boolean).join(' · ')}
              </T>
            ))}
          </>
        ) : null}
        {overruled ? <T color="accent">{t('syncOverruled', { count: overruled })}</T> : null}
        <T variant="bodyS" color="text2">
          {t('syncNote')}
        </T>
      </Card>
      <Invitations />
      <People key={lastSyncAt ? 'synced' : 'new'} account={account} />
      <Card raised={false}>
        <ListRow icon={LogOut} title={t('signOut')} onPress={() => run(() => signOut(db))} />
        <ListRow icon={Trash2} title={t('deleteCloud')} danger onPress={remove} last />
      </Card>
    </Screen>
  );
}

/** Books other people have offered to share. Nothing is added until accepted. */
function Invitations() {
  const { t } = useT();
  const db = useSQLiteContext();
  const [busy, run] = useAction();
  const [invites, setInvites] = useState([]);

  useEffect(() => {
    let live = true;
    authed(db, '/v1/invites').then(
      (data) => live && setInvites(data.invites),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [db]);

  const answer = (invite, accept) =>
    run(async () => {
      await authed(db, accept ? `/v1/invites/${invite.bookId}/accept` : `/v1/invites/${invite.bookId}`, { method: accept ? 'POST' : 'DELETE' });
      setInvites((list) => list.filter((i) => i.bookId !== invite.bookId));
      if (accept) await syncNow(db);
    });

  if (!invites.length) return null;
  return (
    <View style={{ gap: space.sm }}>
      <T variant="label" color="text2">
        {t('invitations')}
      </T>
      {invites.map((invite) => (
        <Card key={invite.bookId} style={{ padding: space.lg, gap: space.sm }}>
          <T variant="titleM">{invite.bookName}</T>
          <T variant="bodyS" color="text2">
            {t('invitedBy', { phone: personLabel({ phone: invite.ownerPhone, email: invite.ownerEmail }), role: t(`role_${invite.role}`) })}
          </T>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button label={t('decline')} tone="outline" style={{ flex: 1 }} disabled={busy} onPress={() => answer(invite, false)} />
            <Button label={t('accept')} style={{ flex: 1 }} disabled={busy} onPress={() => answer(invite, true)} />
          </View>
        </Card>
      ))}
    </View>
  );
}

/** Who can see the active book, and (for the owner) inviting staff. */
function People({ account }) {
  const { t } = useT();
  const db = useSQLiteContext();
  const { book } = useBook();
  const [busy, run] = useAction();
  const [people, setPeople] = useState(null);
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('editor');
  const base = `/v1/books/${book?.id}`;

  const load = useCallback(() => authed(db, `${base}/members`), [db, base]);

  useEffect(() => {
    let live = true;
    // A book that has not uploaded yet answers "not found"; the section stays hidden.
    load().then(
      (data) => live && setPeople(data),
      () => live && setPeople(null),
    );
    return () => {
      live = false;
    };
  }, [load]);

  if (!people) return null;
  const owner = people.members.find((m) => m.userId === account.id)?.role === 'owner';

  const change = (path, options) =>
    run(async () => {
      await authed(db, `${base}${path}`, options);
      setPeople(await load());
    });

  const rows = [
    ...people.members.map((m) => ({ key: m.userId, label: personLabel(m), role: m.role, path: `/members/${m.userId}` })),
    ...people.invites.map((i) => ({ key: i.phone, label: personLabel(i), role: i.role, invited: true, path: `/invites/${i.phone}` })),
  ];

  return (
    <View style={{ gap: space.md }}>
      <T variant="label" color="text2">
        {t('peopleIn', { book: book.name })}
      </T>
      <Card raised={false}>
        {rows.map((person, index) => (
          <ListRow
            key={person.key}
            title={person.label}
            subtitle={[t(`role_${person.role}`), person.invited ? t('invited') : null].filter(Boolean).join(' · ')}
            last={index === rows.length - 1}
            right={
              owner && person.role !== 'owner' ? (
                <IconButton icon={X} label={t('removePerson')} color="error" onPress={() => change(person.path, { method: 'DELETE' })} />
              ) : null
            }
          />
        ))}
      </Card>
      {owner ? (
        <>
          <Field label={t('inviteStaff')} icon={Phone} value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={18} />
          <Segmented
            value={role}
            onChange={setRole}
            options={[
              { value: 'editor', label: t('role_editor') },
              { value: 'viewer', label: t('role_viewer') },
            ]}
          />
          <Button
            label={t('invite')}
            icon={UserPlus}
            tone="soft"
            disabled={busy || phone.replace(/\D/g, '').length < 10}
            onPress={() =>
              run(async () => {
                await authed(db, `${base}/members`, { method: 'POST', body: { phone, role } });
                setPhone('');
                setPeople(await load());
              })
            }
          />
        </>
      ) : null}
    </View>
  );
}
