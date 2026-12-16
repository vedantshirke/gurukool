/** The tutor's in-app notifications (G14) on Supabase (spec 101): claims and payments, created by the fee functions. */
import { rowToNotification, type NotificationRow } from '@gurukool/shared';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { NotificationRepository } from '../types';
import { check, rows } from './result';

export function createSupabaseNotifications(client: SupabaseClient): NotificationRepository {
  return {
    async list() {
      return rows(await client.from('notifications').select('*').order('created_at', { ascending: false }).order('id'), 'notifications').map((n) =>
        rowToNotification(n as NotificationRow),
      );
    },
    async markAllRead() {
      check(await client.rpc('mark_notifications_read'), 'mark notifications read');
    },
  };
}
