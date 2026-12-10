import DateTimePicker from '@react-native-community/datetimepicker';
import { CalendarBlank } from 'phosphor-react-native';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SelectField } from '@/components/ui';
import { formatDay, isoToPickerDate, pickerDateToIso } from '@/lib/dates';
import { colors } from '@/theme/tokens';

type Props = { label: string; value: string; onChange: (iso: string) => void; min?: string; max?: string; thisYear: string; error?: string; helper?: string };

/** An IST calendar date (YYYY-MM-DD). Android: system date dialog. iOS: inline calendar under the field. */
export function DateField({ label, value, onChange, min, max, thisYear, error, helper }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <SelectField label={label} value={formatDay(value, t, thisYear)} onPress={() => setOpen((o) => !o)} icon={<CalendarBlank color={colors.muted} size={20} />} error={error} helper={helper} />
      {open ? (
        <DateTimePicker
          value={isoToPickerDate(value)}
          mode="date"
          minimumDate={min ? isoToPickerDate(min) : undefined}
          maximumDate={max ? isoToPickerDate(max) : undefined}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(event, d) => {
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'set' && d) onChange(pickerDateToIso(d));
          }}
        />
      ) : null}
    </View>
  );
}
