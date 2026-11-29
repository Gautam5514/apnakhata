import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { WEEKDAYS, fromISODate, monthGrid, monthName, toISODate } from '../domain/dates';
import { useT } from '../i18n';
import { IconButton, Tap } from './controls';
import { Sheet } from './Sheet';
import { T } from './Text';
import { radius, space, useTheme } from './theme';

/** Month calendar in a sheet. `min` and `max` are inclusive ISO dates. */
export function DateSheet({ visible, onClose, value, onChange, min, max, title }) {
  if (!visible) return null;
  return <Calendar onClose={onClose} value={value} onChange={onChange} min={min} max={max} title={title} />;
}

function Calendar({ onClose, value, onChange, min, max, title }) {
  const { c } = useTheme();
  const { t, lang } = useT();
  const start = fromISODate(value || min || toISODate());
  const [view, setView] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const today = toISODate();

  const shift = (delta) => {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };
  const cells = monthGrid(view.year, view.month);
  const canBack = !min || toISODate(new Date(view.year, view.month, 0)) >= min;
  const canForward = !max || toISODate(new Date(view.year, view.month + 1, 1)) <= max;

  return (
    <Sheet visible onClose={onClose} title={title || t('date')}>
      <View style={styles.monthRow}>
        <IconButton icon={ChevronLeft} label="Previous month" disabled={!canBack} onPress={() => shift(-1)} />
        <T variant="titleM">{`${monthName(view.month, lang)} ${view.year}`}</T>
        <IconButton icon={ChevronRight} label="Next month" disabled={!canForward} onPress={() => shift(1)} />
      </View>
      <View style={styles.grid}>
        {WEEKDAYS[lang].map((day) => (
          <View key={day} style={styles.cell}>
            <T variant="caption" color="text3">
              {day}
            </T>
          </View>
        ))}
        {cells.map((iso, index) => {
          if (!iso) return <View key={`pad-${index}`} style={styles.cell} />;
          const disabled = (min && iso < min) || (max && iso > max);
          const selected = iso === value;
          return (
            <View key={iso} style={styles.cell}>
              <Tap
                disabled={disabled}
                accessibilityLabel={iso}
                accessibilityState={{ selected }}
                onPress={() => {
                  onChange(iso);
                  onClose();
                }}
                style={[
                  styles.day,
                  selected && { backgroundColor: c.primary },
                  !selected && iso === today && { borderWidth: 1.5, borderColor: c.primary },
                ]}
              >
                <T variant="bodyS" color={selected ? 'onPrimary' : 'text'} weight={selected ? 700 : 500}>
                  {Number(iso.slice(8))}
                </T>
              </Tap>
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingBottom: space.sm },
  cell: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  day: { width: 42, height: 42, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
