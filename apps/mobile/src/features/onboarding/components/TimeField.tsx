import DateTimePicker from '@react-native-community/datetimepicker';
import { Clock } from 'phosphor-react-native';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SelectField } from '@/components/ui';
import { clockToPickerDate, formatClock, pickerDateToClock } from '@/lib/time';
import { colors } from '@/theme/tokens';

type Props = { label: string; value: string; onChange: (hhmm: string) => void; error?: string };

/** A class time ("HH:MM"). Android: the system time dialog. iOS: an inline spinner under the field. */
export function TimeField({ label, value, onChange, error }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1, minWidth: 140 }}>
      <SelectField label={label} value={formatClock(value, t)} onPress={() => setOpen((o) => !o)} icon={<Clock color={colors.muted} size={20} />} error={error} />
      {open ? (
        <DateTimePicker
          value={clockToPickerDate(value)}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          minuteInterval={5}
          onChange={(event, date) => {
            if (Platform.OS !== 'ios') setOpen(false);
            if (event.type === 'set' && date) onChange(pickerDateToClock(date));
          }}
        />
      ) : null}
    </View>
  );
}
