import { formatIndianMobile, formatRupees, parsePastedList, type Batch } from '@gurukool/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { CheckSquare, Square, X } from 'phosphor-react-native';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Avatar, Button, Field, Note, Pills, Screen, SearchField, Skeleton, Text, TopBar } from '@/components/ui';
import { useBatches, useStudents } from '@/features/shared/hooks/useCore';
import { clock } from '@/services/clock';
import { contacts, type ContactsPermission, type PhoneContact } from '@/services/contacts';
import { showToast } from '@/stores/toast';
import { colors, radius, space, type as typeTokens } from '@/theme/tokens';

import { useAddGuard } from '@/features/monetization/hooks/usePlan';

import { useCreateStudents } from '../hooks/useStudents';

/** One student to create in the names step. */
type Draft = { key: string; childName: string; parentName: string; phone: string };
type Step = 'pick' | 'paste' | 'names';

/**
 * G18 — Bulk add: pick parents from contacts (1a) or paste a list (1b), then add each child's name (2).
 * Everyone joins today in one batch with the batch's fee and due day.
 */
export function ImportContactsScreen() {
  const params = useLocalSearchParams<{ batchId?: string; source?: string }>();
  const [step, setStep] = useState<Step>(params.source === 'paste' ? 'paste' : 'pick');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const batches = useBatches();
  const active = (batches.data ?? []).filter((b) => b.active);
  const fixedBatch = active.find((b) => b.id === params.batchId);

  // Back from the names step returns to the step it came from.
  const [from, setFrom] = useState<Exclude<Step, 'names'>>('pick');
  const toNames = (origin: Exclude<Step, 'names'>) => (rows: Draft[]) => {
    setDrafts(rows);
    setFrom(origin);
    setStep('names');
  };

  // Every student needs a batch; without one the intro and names step had nothing to show (device check, 003).
  if (batches.isSuccess && active.length === 0) return <NoBatch title={params.source === 'paste' ? 'students.import.pasteTitle' : 'students.import.contactsTitle'} />;
  if (step === 'names') return <NamesStep drafts={drafts} setDrafts={setDrafts} batches={active} fixedBatch={fixedBatch} onBack={() => setStep(from)} />;
  if (step === 'paste') return <PasteStep onNext={toNames('paste')} />;
  return <PickStep batchName={fixedBatch?.name ?? active[0]?.name ?? ''} onNext={toNames('pick')} onPaste={() => setStep('paste')} />;
}

function NoBatch({ title }: { title: 'students.import.pasteTitle' | 'students.import.contactsTitle' }) {
  const { t } = useTranslation();
  return (
    <Screen header={<TopBar title={t(title)} />}>
      <Note tone="warning">{t('students.form.noBatches')}</Note>
      <Button kind="secondary" label={t('students.form.createBatch')} onPress={() => router.push('/batches/new')} />
    </Screen>
  );
}

// ── Step 1a: contacts ────────────────────────────────────────────────────────────────────────────────────────────

function PickStep({ batchName, onNext, onPaste }: { batchName: string; onNext: (rows: Draft[]) => void; onPaste: () => void }) {
  const { t } = useTranslation();
  const students = useStudents();
  const [permission, setPermission] = useState<ContactsPermission | 'checking'>('checking');
  const [list, setList] = useState<PhoneContact[] | null>(null);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());

  useEffect(() => {
    let live = true;
    contacts
      .permission()
      .then((p) => live && setPermission(p))
      .catch(() => live && setPermission('denied'));
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (permission !== 'granted' || list) return;
    contacts
      .list()
      .then(setList)
      .catch(() => setList([]));
  }, [permission, list]);

  const parents = useMemo(() => new Set((students.data ?? []).map((s) => s.parentPhone)), [students.data]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    if (!q || !list) return list ?? [];
    return list.filter((c) => c.name.toLowerCase().includes(q) || (digits.length >= 3 && c.phone.includes(digits)));
  }, [list, query]);

  const ask = async () => setPermission(await contacts.request().catch(() => 'denied' as const));
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const next = () => onNext((list ?? []).filter((c) => picked.has(c.id)).map((c) => ({ key: `c${c.id}`, childName: '', parentName: c.name, phone: c.phone })));

  const header = (
    <TopBar
      title={t('students.import.contactsTitle')}
      right={
        picked.size ? (
          <Text variant="label" color="muted" style={styles.count}>
            {t('students.import.selected', { count: picked.size })}
          </Text>
        ) : null
      }
    />
  );

  if (permission === 'checking') {
    return (
      <Screen header={header}>
        <Skeleton height={140} />
      </Screen>
    );
  }
  if (permission === 'undetermined') {
    return (
      <Screen header={header} footer={<Button kind="ghost" label={t('students.import.pasteInstead')} onPress={onPaste} />}>
        <View style={styles.card}>
          <Text variant="title" accessibilityRole="header">
            {t('students.import.permissionTitle')}
          </Text>
          <Text color="ink2">{t('students.import.permissionBody')}</Text>
          <Button label={t('students.import.allow')} onPress={() => void ask()} />
        </View>
      </Screen>
    );
  }
  if (permission === 'denied') {
    return (
      <Screen header={header}>
        <Note tone="warning">{t('students.import.denied')}</Note>
        <Button label={t('students.import.openSettings')} onPress={() => void contacts.openSettings()} />
        <Button kind="secondary" label={t('students.import.pasteInstead')} onPress={onPaste} />
      </Screen>
    );
  }

  return (
    <Screen
      header={header}
      scroll={false}
      footer={<Button label={picked.size ? t('students.import.next_count', { count: picked.size }) : t('students.import.next')} disabled={!picked.size} onPress={next} />}>
      <Text color="ink2">{t('students.import.intro', { batch: batchName })}</Text>
      <SearchField value={query} onChangeText={setQuery} placeholder={t('students.import.search')} clearLabel={t('common.close')} />
      {!list ? (
        <Text color="muted" accessibilityLiveRegion="polite">
          {t('students.import.loading')}
        </Text>
      ) : list.length === 0 ? (
        <View style={styles.gap}>
          <Text color="muted">{t('students.import.noContacts')}</Text>
          <Button kind="secondary" label={t('students.import.pasteInstead')} onPress={onPaste} />
        </View>
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(c) => c.id}
          keyboardShouldPersistTaps="handled"
          style={styles.list}
          initialNumToRender={20}
          renderItem={({ item }) => {
            const on = picked.has(item.id);
            const known = parents.has(item.phone);
            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={`${item.name}, ${formatIndianMobile(item.phone)}${known ? `, ${t('students.import.alreadyParent')}` : ''}`}
                onPress={() => toggle(item.id)}
                style={styles.contact}>
                <Avatar name={item.name} size={40} />
                <View style={styles.flex}>
                  <Text variant="bodyStrong" numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text variant="caption" color="muted">
                    {known ? `${formatIndianMobile(item.phone)} · ${t('students.import.alreadyParent')}` : formatIndianMobile(item.phone)}
                  </Text>
                </View>
                {on ? <CheckSquare color={colors.accent} size={26} weight="fill" /> : <Square color={colors.muted} size={26} />}
              </Pressable>
            );
          }}
        />
      )}
    </Screen>
  );
}

// ── Step 1b: paste ───────────────────────────────────────────────────────────────────────────────────────────────

function PasteStep({ onNext }: { onNext: (rows: Draft[]) => void }) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const parsed = useMemo(() => parsePastedList(text), [text]);
  const found = parsed.rows.length;
  const skipped = parsed.skipped.length;
  const summary = text.trim()
    ? [t('students.import.pasteFound', { count: found }), skipped ? t('students.import.pasteSkipped', { count: skipped }) : null].filter(Boolean).join(' · ')
    : '';
  return (
    <Screen
      header={<TopBar title={t('students.import.pasteTitle')} />}
      footer={
        <Button
          label={t('students.import.review')}
          disabled={!found}
          onPress={() => onNext(parsed.rows.map((r, i) => ({ key: `p${i}`, childName: r.childName ?? '', parentName: r.parentName ?? '', phone: r.phone })))}
        />
      }>
      <Text color="ink2">{t('students.import.pasteIntro')}</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        multiline
        textAlignVertical="top"
        placeholder={t('students.import.pastePh')}
        placeholderTextColor={colors.placeholder}
        accessibilityLabel={t('students.import.pasteTitle')}
        autoCorrect={false}
        maxFontSizeMultiplier={1.3}
        style={styles.paste}
      />
      {summary ? (
        <Text variant="label" color={found ? 'ink2' : 'muted'} accessibilityLiveRegion="polite">
          {summary}
        </Text>
      ) : null}
    </Screen>
  );
}

// ── Step 2: children's names ─────────────────────────────────────────────────────────────────────────────────────

function NamesStep({
  drafts,
  setDrafts,
  batches,
  fixedBatch,
  onBack,
}: {
  drafts: Draft[];
  setDrafts: (d: Draft[]) => void;
  batches: Batch[];
  fixedBatch?: Batch;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [batchId, setBatchId] = useState(fixedBatch?.id ?? batches[0]?.id ?? '');
  const [errors, setErrors] = useState<Record<string, { child?: string; parent?: string }>>({});
  const create = useCreateStudents();
  const guard = useAddGuard();
  const batch = batches.find((b) => b.id === batchId);
  const set = (key: string, patch: Partial<Draft>) => setDrafts(drafts.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  const remove = (key: string) => {
    const left = drafts.filter((d) => d.key !== key);
    setDrafts(left);
    if (!left.length) onBack();
  };

  const save = () => {
    const next: typeof errors = {};
    for (const d of drafts) {
      const e = { child: d.childName.trim() ? undefined : t('common.required'), parent: d.parentName.trim() ? undefined : t('common.required') };
      if (e.child || e.parent) next[d.key] = e;
    }
    setErrors(next);
    if (Object.keys(next).length || !batch) return;
    const today = clock.todayIST();
    guard({ count: drafts.length }, () => create.mutate(
      drafts.map((d) => ({
        batchId: batch.id,
        name: d.childName.trim(),
        parentName: d.parentName.trim(),
        parentPhone: d.phone,
        monthlyFee: batch.monthlyFee,
        dueDay: batch.dueDay,
        joinedOn: today,
      })),
      {
        onSuccess: (made) => {
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/students');
          showToast({ message: t('students.import.added', { count: made.length }) });
        },
        onError: () => showToast({ message: t('common.errorGeneric'), tone: 'danger' }),
      },
    ));
  };

  return (
    <Screen
      header={<TopBar title={t('students.import.namesTitle')} onBack={onBack} />}
      footer={<Button label={t('students.import.saveAll', { count: drafts.length })} onPress={save} loading={create.isPending} disabled={!batch} />}>
      <Text color="ink2">
        {t('students.import.namesIntro', { count: drafts.length, batch: batch?.name ?? '', fee: batch ? formatRupees(batch.monthlyFee) : '' })}
      </Text>
      {!fixedBatch && batches.length > 1 ? (
        <View style={styles.gap}>
          <Text variant="label" color="ink2">
            {t('students.import.batchPick')}
          </Text>
          <Pills options={batches.map((b) => ({ value: b.id, label: b.name }))} selected={[batchId]} onChange={([v]) => v && setBatchId(v)} />
        </View>
      ) : null}
      {drafts.map((d) => (
        <View key={d.key} style={styles.card}>
          <View style={styles.row}>
            <Text variant="caption" color="muted" style={styles.flex}>
              {t('students.import.parentLabel', { name: d.parentName || '—', phone: formatIndianMobile(d.phone) })}
            </Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('students.import.remove', { name: d.childName || d.parentName || formatIndianMobile(d.phone) })} onPress={() => remove(d.key)} style={styles.remove}>
              <X color={colors.muted} size={20} />
            </Pressable>
          </View>
          <Field label={t('students.import.childName')} value={d.childName} onChangeText={(v) => set(d.key, { childName: v })} error={errors[d.key]?.child} autoCapitalize="words" />
          <Field label={t('students.import.parentNameField')} value={d.parentName} onChangeText={(v) => set(d.key, { parentName: v })} error={errors[d.key]?.parent} autoCapitalize="words" />
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: space.sm },
  count: { paddingRight: space.sm },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  remove: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -space.md, marginVertical: -space.sm },
  list: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.lg },
  contact: { flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64, paddingHorizontal: space.lg, borderBottomWidth: 1, borderBottomColor: colors.line },
  paste: {
    ...typeTokens.body,
    minHeight: 200,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    padding: space.lg,
    color: colors.ink,
  },
});
