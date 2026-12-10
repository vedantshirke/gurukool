import { router } from 'expo-router';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Fab, Screen, Skeleton, Text, TopBar } from '@/components/ui';

import { BatchCard } from '../components/BatchCard';
import { useBatchOverview } from '../hooks/useBatchAdmin';

/** G20 — Batches: every batch with its schedule, students, fee and how much of this month is paid. */
export function BatchesScreen() {
  const { t } = useTranslation();
  const { isPending, isError, items } = useBatchOverview();
  return (
    <View style={{ flex: 1 }}>
      <Screen header={<TopBar title={t('batches.list.title')} />}>
        {isPending ? (
          [0, 1].map((i) => <Skeleton key={i} height={112} />)
        ) : isError ? (
          <Text>{t('common.errorGeneric')}</Text>
        ) : items.length === 0 ? (
          <Text variant="body" color="muted">
            {t('batches.list.empty')}
          </Text>
        ) : (
          items.map((it) => <BatchCard key={it.batch.id} item={it} onPress={() => router.push({ pathname: '/batches/[id]', params: { id: it.batch.id } })} />)
        )}
        {/* Room for the floating button. */}
        <View style={{ height: 72 }} />
      </Screen>
      <Fab label={t('batches.list.new')} onPress={() => router.push('/batches/new')} />
    </View>
  );
}
