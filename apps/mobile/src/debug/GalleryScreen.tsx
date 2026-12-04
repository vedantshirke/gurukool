/* Dev-only component gallery (spec 000, AC-000.7). Sample copy is hard-coded on purpose: this screen is never
   shown to users and exists to compare the UI kit with the Figma "Components" page at 360 px. */
import { CalendarBlank, CurrencyInr, Phone, WhatsappLogo } from 'phosphor-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import {
  AttendanceRow,
  Avatar,
  Button,
  FeeRow,
  Field,
  Note,
  Pills,
  Screen,
  SelectField,
  Sheet,
  StatusChip,
  Text,
  ToggleRow,
  TopBar,
  type ChipStatus,
  type Mark,
} from '@/components/ui';
import { SUPPORTED, type AppLocale } from '@/i18n';
import { colors, radius, space, type TypeToken } from '@/theme/tokens';

const noop = () => undefined;
const VARIANTS: TypeToken[] = ['display', 'amount', 'title', 'subtitle', 'body', 'bodyStrong', 'label', 'caption', 'overline'];
const STATUSES: ChipStatus[] = ['paid', 'due', 'overdue', 'claimed', 'partial', 'waived', 'leave', 'holiday', 'pro'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => ({ value: d, label: d }));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" color="accentText">
        {title}
      </Text>
      {children}
    </View>
  );
}

export function GalleryScreen() {
  const { i18n } = useTranslation();
  const [mark, setMark] = useState<Mark>('present');
  const [toggle, setToggle] = useState(true);
  const [days, setDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  const [method, setMethod] = useState(['cash']);
  const [name, setName] = useState('Ishaan Joshi');

  return (
    <Screen>
      <TopBar title="Component gallery" />

      <Section title="Language (AC-000.6)">
        <Pills
          options={SUPPORTED.map((l) => ({ value: l, label: { en: 'English', mr: 'मराठी', hi: 'हिंदी' }[l] }))}
          selected={[i18n.language as AppLocale]}
          onChange={([l]) => void i18n.changeLanguage(l)}
        />
      </Section>

      <Section title="Text styles">
        {VARIANTS.map((v) => (
          <Text key={v} variant={v}>
            {v === 'amount' ? '₹18,500' : `${v} — November fees / नोव्हेंबरची फी`}
          </Text>
        ))}
      </Section>

      <Section title="Button — kinds × states">
        <Button label="Save payment" onPress={noop} />
        <Button label="Save payment (disabled)" onPress={noop} disabled />
        <Button label="Saving" onPress={noop} loading />
        <Button kind="secondary" label="Not received yet" onPress={noop} />
        <Button kind="whatsapp" label="Send reminders to 7 parents" icon={<WhatsappLogo color={colors.onInk} size={20} />} onPress={noop} />
        <Button kind="accent" label="Start Pro · ₹149/month" onPress={noop} />
        <Button kind="ghost" label="I'll add it later" onPress={noop} />
      </Section>

      <Section title="Status chip">
        <View style={styles.wrap}>
          {STATUSES.map((s) => (
            <StatusChip key={s} status={s} />
          ))}
          <StatusChip status="paid" label="Active" />
        </View>
      </Section>

      <Section title="Avatar">
        <View style={styles.wrap}>
          <Avatar name="Aarav Deshmukh" size={32} />
          <Avatar name="Riya Patil" />
          <Avatar name="Kavita Deshmukh" tone="neutral" />
          <Avatar name="Sunita Kulkarni" size={64} />
          <Avatar name="सुनीता कुलकर्णी" size={56} />
        </View>
      </Section>

      <Section title="Fee row — every status">
        <FeeRow name="Riya Patil" meta="Class 8 · Evening Maths" amount={1200_00} status="claimed" onPress={noop} />
        <FeeRow name="Aarav Deshmukh" meta="Class 10 · Morning Science" amount={1500_00} status="overdue" onPress={noop} />
        <FeeRow name="Sanika More" meta="Class 8 · Evening Maths" amount={1200_00} status="due" onPress={noop} />
        <FeeRow name="Om Pawar" meta="Class 6 · Evening Maths" amount={500_00} status="partial" onPress={noop} />
        <FeeRow name="Tanvi Shinde" meta="Class 8 · Evening Maths" amount={1200_00} status="paid" onPress={noop} />
        <FeeRow name="A student with a very long name for wrapping" meta="Class 12 · Board preparation batch, weekends" amount={12500_00} status="waived" />
      </Section>

      <Section title="Attendance row">
        <AttendanceRow name="Arjun Kale" meta="Roll 3 · tap to change" mark={mark} onChange={setMark} />
        <AttendanceRow name="Om Pawar" meta="Roll 7" mark="absent" onChange={noop} />
        <AttendanceRow name="Sanika More" meta="Roll 14 · Leave till 20 Nov" mark="leave" />
      </Section>

      <Section title="Toggle row">
        <View style={styles.list}>
          <ToggleRow title="On the due day" sub="5th of every month, 10:00 am" value={toggle} onChange={setToggle} />
          <View style={styles.divider} />
          <ToggleRow title="Final reminder after 10 days" sub="A firmer note, still polite" value={false} onChange={noop} />
          <View style={styles.divider} />
          <ToggleRow title="Disabled (Pro only)" value={false} onChange={noop} disabled />
        </View>
      </Section>

      <Section title="Field">
        <Field label="Student's full name" value={name} onChangeText={setName} />
        <Field label="Parent's WhatsApp number" prefix="+91" keyboardType="phone-pad" placeholder="98901 22654" helper="Reminders and receipts go to this number." icon={<Phone color={colors.muted} size={20} />} />
        <Field label="Monthly fee" prefix="₹" value="1,200" icon={<CurrencyInr color={colors.muted} size={20} />} error="Enter an amount above ₹0" />
        <Field label="Joined on" value="18 Nov 2026" editable={false} icon={<CalendarBlank color={colors.muted} size={20} />} />
      </Section>

      <Section title="Select field and note">
        <SelectField label="Starts" value="5:00 pm" onPress={noop} />
        <SelectField label="Ends" value="4:00 pm" onPress={noop} error="The class must end after it starts." />
        <Note>Use the number parents already have saved, so reminders feel familiar.</Note>
        <Note tone="success">Sent to Mrs. Shinde on WhatsApp at 9:12 am.</Note>
        <Note tone="secure">No KYC, no fees. Money reaches you instantly.</Note>
      </Section>

      <Section title="Pills — single and multi">
        <Pills
          options={[
            { value: 'cash', label: 'Cash' },
            { value: 'upi', label: 'UPI (outside the link)' },
            { value: 'bank', label: 'Bank transfer' },
          ]}
          selected={method}
          onChange={setMethod}
        />
        <Pills options={DAYS} selected={days} onChange={setDays} multi />
      </Section>

      <Section title="Sheet (standalone)">
        <View style={styles.sheetStage}>
          <Sheet title="Riya's parent says they've paid" standalone>
            <StatusChip status="claimed" />
            <Text color="muted">Marked paid on 17 Nov, 8:42 pm · UPI reference ending 4821</Text>
            <Button label="Yes, I received it" onPress={noop} />
            <Button kind="secondary" label="Not received yet" onPress={noop} />
          </Sheet>
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, alignItems: 'center' },
  list: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  divider: { height: 1, backgroundColor: colors.line, marginHorizontal: space.lg },
  sheetStage: { backgroundColor: colors.scrim, borderRadius: radius.lg, paddingTop: space.xxxl, overflow: 'hidden' },
});
