import type { Plan } from '@gurukool/shared';
/* G99 — debug menu (dev/QA builds only, AC-000.8). State controls for the mock backend, then a jump list to every
   screen. Copy is hard-coded on purpose: users never see this screen. */
import { useQueryClient } from '@tanstack/react-query';
import { Link, type Href } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Pills, Screen, StatusChip, Text } from '@/components/ui';
import { config } from '@/lib/config';
import { useRepositories } from '@/repositories/RepositoryProvider';
import { useDevState } from '@/stores/devState';
import { colors, radius, space } from '@/theme/tokens';

import { debugActions } from './actions';
import screens from './screens.json';

/** Spec 100: which backend the app talks to (auth, tutor, batches, students; the rest is mock in hybrid mode). */
const DATA_LABEL =
  config.dataSource === 'mock'
    ? 'Data: mock'
    : `Data: Supabase (${/127\.0\.0\.1|localhost|192\.168\.|10\.0\.2\.2/.test(config.supabaseUrl) ? 'local' : config.supabaseUrl.includes('sjlnkscwdeoqyusnehtx') ? 'gurukool-dev' : 'hosted'})`;
const SERVER = config.dataSource === 'supabase';

const ACCOUNT_LABEL = { seeded: 'Seeded account', empty: 'Empty account', onboarding: 'Mid-onboarding', signedOut: 'Signed out' } as const;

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

export function DebugMenuScreen() {
  const queryClient = useQueryClient();
  const ctx = { queryClient };
  const repos = useRepositories();
  const [serverNote, setServerNote] = useState<string | null>(null);
  const { today, dayOffset, plan, nextPurchase, account } = useDevState();

  return (
    <Screen>
      <Text variant="display">Debug menu</Text>
      <View style={styles.status}>
        <StatusChip status={plan === 'pro' ? 'pro' : 'waived'} label={plan === 'pro' ? 'Pro' : 'Free'} />
        <StatusChip status="holiday" label={`IST ${today}${dayOffset ? ` (+${dayOffset}d)` : ''}`} />
        <StatusChip status={account === 'seeded' ? 'paid' : 'due'} label={ACCOUNT_LABEL[account]} />
        <StatusChip status={SERVER ? 'claimed' : 'waived'} label={DATA_LABEL} />
      </View>

      <Section title="Plan">
        <Pills
          options={[
            { value: 'free', label: 'Free (15 students)' },
            { value: 'pro', label: 'Pro monthly' },
            { value: 'proYearly', label: 'Pro yearly' },
          ]}
          selected={[plan]}
          onChange={([p]) => p && (p === 'proYearly' ? debugActions.setPlan(ctx, 'pro', 'yearly') : debugActions.setPlan(ctx, p as Plan))}
        />
        <Button kind="secondary" label="Expire Pro now (cancelled, end date passed)" onPress={() => debugActions.expirePro(ctx)} />
        <Button kind="secondary" label="Fill to 15 students" onPress={() => (SERVER ? void debugActions.fillStudentsOnServer(ctx, repos, 15) : debugActions.fillStudents(ctx, 15))} />
        <Button kind="secondary" label="Fill to 26 students" onPress={() => (SERVER ? void debugActions.fillStudentsOnServer(ctx, repos, 26) : debugActions.fillStudents(ctx, 26))} />
        <Text variant="label" color="ink2">
          Next purchase
        </Text>
        <Pills
          options={[
            { value: 'succeed', label: 'Succeeds' },
            { value: 'cancel', label: 'Tutor cancels' },
            { value: 'fail', label: 'Fails' },
          ]}
          selected={[nextPurchase]}
          onChange={([v]) => v && debugActions.setNextPurchase(ctx, v as 'succeed' | 'cancel' | 'fail')}
        />
      </Section>

      <Section title="Clock (IST)">
        <View style={styles.row}>
          <View style={styles.cell}>
            <Button kind="secondary" label="+1 day" onPress={() => debugActions.advanceDays(ctx, 1)} />
          </View>
          <View style={styles.cell}>
            <Button kind="secondary" label="+5 days" onPress={() => debugActions.advanceDays(ctx, 5)} />
          </View>
          <View style={styles.cell}>
            <Button kind="ghost" label="Reset" onPress={() => debugActions.resetClock(ctx)} />
          </View>
        </View>
      </Section>

      <Section title="Data">
        <Button
          kind="secondary"
          label="Seed overdue fees"
          onPress={() =>
            SERVER
              ? void debugActions.seedOverdueOnServer(ctx, repos).then((note) => setServerNote(note))
              : debugActions.seedOverdue(ctx)
          }
        />
        {serverNote ? (
          <Text variant="caption" color="ink2">
            {serverNote}
          </Text>
        ) : null}
        <Button kind="secondary" label="Seed calendar & attendance" onPress={() => debugActions.seedCalendar(ctx)} />
        <Button kind="secondary" label="Parent stops messages" onPress={() => void debugActions.parentMessages(ctx, SERVER ? repos : null, false)} />
        <Button kind="secondary" label="Parent turns messages back on" onPress={() => void debugActions.parentMessages(ctx, SERVER ? repos : null, true)} />
        <Button kind="secondary" label="Parent asks to delete their data" onPress={() => void debugActions.parentRequestsDeletion(ctx, SERVER ? repos : null)} />
        {SERVER ? (
          <>
            <Button kind="ghost" label="Sign out and clear this phone" onPress={() => void debugActions.signOutAndClear(ctx, repos)} />
            <Text variant="caption" color="ink2">
              {'Accounts live on Supabase. On the local stack, +91 98220 41410 / 123456 is Sunita\'s designed account and +91 90000 00001 / 123456 a new one.'}
            </Text>
          </>
        ) : (
          <>
            <Button kind="secondary" label="Empty account (first day)" onPress={() => debugActions.emptyAccount(ctx)} />
            <Button kind="secondary" label="Sign in as Sunita (designed seed)" onPress={() => debugActions.resetSeed(ctx)} />
            <Button kind="ghost" label="Fresh install (signed out)" onPress={() => debugActions.freshInstall(ctx)} />
          </>
        )}
      </Section>

      <Section title="Screens">
        <Link href="/debug/gallery" style={styles.link}>
          <Text variant="bodyStrong">Component gallery</Text>
        </Link>
        {screens
          .filter((s) => !s.route.includes('['))
          .map((s) => (
            <Link key={s.id} href={s.route as Href} style={styles.link}>
              <Text variant="bodyStrong">
                {s.id} · {s.title}
              </Text>
            </Link>
          ))}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  status: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  cell: { flex: 1 },
  link: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.lg },
});
