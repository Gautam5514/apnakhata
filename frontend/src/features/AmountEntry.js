/** Shared full-screen amount entry: big figure, amount in words, chips, keypad, save. */
import { Image } from 'expo-image';
import { Calendar, Camera, ImageIcon, Pencil, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { evaluate, hasOperator, prettyExpression } from '../domain/calc';
import { friendlyDate, toISODate } from '../domain/dates';
import { formatINR } from '../domain/money';
import { amountInWords } from '../domain/words';
import { useT } from '../i18n';
import { attachmentUri, cameraAvailable, pickAttachment } from '../services/attachments';
import { haptics } from '../services/haptics';
import { showToast } from '../store/ui';
import { Button, Chip, Field } from '../ui/controls';
import { DateSheet } from '../ui/DateSheet';
import { Keypad } from '../ui/Keypad';
import { Header, Screen, goBack } from '../ui/Screen';
import { Sheet, afterSheetCloses } from '../ui/Sheet';
import { T } from '../ui/Text';
import { radius, sizes, space, useTheme } from '../ui/theme';

/**
 * @param {{ title: string, tone: 'gave'|'got', expr: string, setExpr: Function,
 *   date: string, setDate: Function, note: string, setNote: Function,
 *   photo?: string|null, setPhoto?: Function, saveLabel: (amount: string) => string,
 *   onSave: (paise: number) => Promise<void>, top?: any, toggle?: {label: string, hint: string, value: boolean, onChange: Function} }} props
 */
export function AmountEntry({ title, tone, expr, setExpr, date, setDate, note, setNote, photo, setPhoto, saveLabel, onSave, top, toggle }) {
  const { c } = useTheme();
  const { t, lang } = useT();
  const insets = useSafeAreaInsets();
  const [calendar, setCalendar] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [saving, setSaving] = useState(false);

  const value = evaluate(expr);
  const valid = value !== null && value > 0;
  const words = { today: t('today'), yesterday: t('yesterday'), tomorrow: t('tomorrow') };
  const shown = expr ? prettyExpression(expr) : '0';

  const submit = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await onSave(value);
      haptics.success();
    } catch (error) {
      console.error(error);
      setSaving(false);
      showToast(t('somethingWrong'), { tone: 'error' });
    }
  };

  const attach = async (source) => {
    setPhotoSheet(false);
    try {
      await afterSheetCloses();
      const picked = await pickAttachment(source);
      if (picked) setPhoto(picked);
    } catch (error) {
      console.error(error);
      showToast(t('somethingWrong'), { tone: 'error' });
    }
  };

  return (
    <Screen header={<Header title={title} tone={tone} onBack={goBack} backIcon={X} />}>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.top}>
        {top}
        <View style={[styles.amountBox, { backgroundColor: c.surface, borderColor: c.divider }]}>
          <View style={styles.amountRow}>
            <T variant="headline" color={tone}>
              ₹
            </T>
            <T
              variant="amountXL"
              color={expr ? tone : 'text3'}
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ flexShrink: 1, fontVariant: ['tabular-nums'] }}
              accessibilityLiveRegion="polite"
            >
              {shown}
            </T>
          </View>
          {hasOperator(expr) && value !== null ? (
            <T variant="titleM" color="text2" center>
              = {formatINR(value)}
            </T>
          ) : null}
          <T variant="bodyS" color={expr && !valid ? 'error' : 'text2'} center>
            {valid ? amountInWords(value, lang) : t(expr ? 'invalidAmount' : 'enterAmount')}
          </T>
        </View>

        <View style={styles.chips}>
          <Chip icon={Calendar} label={friendlyDate(date, lang, words)} onPress={() => setCalendar(true)} />
          <Chip icon={Pencil} label={t('note')} selected={Boolean(note)} onPress={() => setEditingNote(true)} />
          {setPhoto ? (
            <Chip icon={Camera} label={t(photo ? 'photoAdded' : 'photo')} selected={Boolean(photo)} onPress={() => setPhotoSheet(true)} />
          ) : null}
        </View>

        {editingNote || note ? (
          <Field
            placeholder={t('notePlaceholder')}
            value={note}
            onChangeText={setNote}
            autoFocus={editingNote}
            onFocus={() => setEditingNote(true)}
            onBlur={() => setEditingNote(false)}
            onSubmitEditing={() => setEditingNote(false)}
            returnKeyType="done"
            maxLength={140}
          />
        ) : null}
        {photo ? <Image source={{ uri: attachmentUri(photo) }} style={styles.photo} contentFit="cover" /> : null}
        {toggle ? (
          <View style={[styles.toggle, { backgroundColor: c.surface, borderColor: c.divider }]}>
            <View style={{ flex: 1 }}>
              <T variant="label" weight={500}>
                {toggle.label}
              </T>
              <T variant="caption" color="text3">
                {toggle.hint}
              </T>
            </View>
            <Switch
              value={toggle.value}
              onValueChange={toggle.onChange}
              trackColor={{ true: c.primary, false: c.outline }}
              thumbColor="#FFFFFF"
              activeThumbColor="#FFFFFF"
              accessibilityLabel={toggle.label}
            />
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.md }]}>
        {editingNote ? null : <Keypad onChange={setExpr} />}
        <Button
          tone={tone}
          height={sizes.moneyButton}
          caps
          disabled={!valid || saving}
          label={valid ? saveLabel(formatINR(value)) : t('save')}
          onPress={submit}
        />
      </View>

      <DateSheet visible={calendar} onClose={() => setCalendar(false)} value={date} max={toISODate()} onChange={setDate} />
      <Sheet visible={photoSheet} onClose={() => setPhotoSheet(false)} title={t('photo')}>
        {cameraAvailable ? <Button label={t('camera')} icon={Camera} tone="soft" onPress={() => attach('camera')} /> : null}
        <Button label={t('gallery')} icon={ImageIcon} tone="soft" onPress={() => attach('library')} />
        {photo ? (
          <Button
            label={t('removePhoto')}
            icon={Trash2}
            tone="danger"
            onPress={() => {
              setPhoto(null);
              setPhotoSheet(false);
            }}
          />
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.md },
  amountBox: { borderRadius: radius.md, borderWidth: 1, paddingVertical: space.lg, paddingHorizontal: space.lg, alignItems: 'center', gap: space.xxs },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, maxWidth: '100%' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  photo: { width: '100%', height: 140, borderRadius: radius.md },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderWidth: 1, borderRadius: radius.md },
  bottom: { paddingHorizontal: space.lg, paddingTop: space.sm, gap: space.sm },
});
