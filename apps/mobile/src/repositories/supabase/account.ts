/**
 * The tutor's own row on Supabase (spec 100): profile, languages, templates (TutorRepository) and reminder settings
 * (SettingsRepository). Plan columns are read-only here; spec 105 writes them on the server.
 */
import { ReminderSettings, rowToReminderSettings, rowToTutor, Tutor, tutorPatchToRow, type TutorRow } from '@gurukool/shared';
import type { SupabaseClient } from '@supabase/supabase-js';

import { AuthError } from '../errors';
import type { SettingsRepository, TutorRepository } from '../types';
import { check, one } from './result';

const TUTOR_COLUMNS = '*';

export function createSupabaseTutor(client: SupabaseClient): TutorRepository & { row(): Promise<TutorRow | null> } {
  const row = async (): Promise<TutorRow | null> => {
    const { session } = check(await client.auth.getSession(), 'getSession');
    if (!session) return null;
    return check(await client.from('tutors').select(TUTOR_COLUMNS).eq('user_id', session.user.id).maybeSingle<TutorRow>(), 'tutor');
  };
  const signedIn = async (): Promise<TutorRow> => {
    const r = await row();
    if (!r) throw new AuthError('not_signed_in');
    return r;
  };

  return {
    row,
    async me() {
      const r = await row();
      return r ? rowToTutor(r) : null;
    },
    async create(input) {
      const { session } = check(await client.auth.getSession(), 'getSession');
      if (!session) throw new AuthError('not_signed_in');
      // Same checks as the mock before anything is sent; the database sets the phone and owner itself.
      Tutor.parse({ ...input, id: 'new', phone: `+${session.user.phone}`, plan: 'free' });
      const inserted = one(await client.from('tutors').insert(tutorPatchToRow(input)).select(TUTOR_COLUMNS).single<TutorRow>(), 'create tutor');
      return rowToTutor(inserted);
    },
    async update(patch) {
      const current = rowToTutor(await signedIn());
      Tutor.parse({ ...current, ...patch });
      const changes = tutorPatchToRow(patch);
      if (Object.keys(changes).length === 0) return current; // nothing to send (PostgREST would return no row)
      const updated = one(await client.from('tutors').update(changes).eq('id', current.id).select(TUTOR_COLUMNS).single<TutorRow>(),
        'update tutor',
      );
      return rowToTutor(updated);
    },
  };
}

export function createSupabaseSettings(client: SupabaseClient, tutor: { row(): Promise<TutorRow | null> }): SettingsRepository {
  return {
    async reminders() {
      const r = await tutor.row();
      if (!r) throw new AuthError('not_signed_in');
      return rowToReminderSettings(r.reminder_settings);
    },
    async setReminders(s) {
      const valid = ReminderSettings.parse(s);
      const r = await tutor.row();
      if (!r) throw new AuthError('not_signed_in');
      const updated = one(await client.from('tutors').update({ reminder_settings: valid }).eq('id', r.id).select('reminder_settings').single<Pick<TutorRow, 'reminder_settings'>>(),
        'update reminder settings',
      );
      return rowToReminderSettings(updated.reminder_settings);
    },
  };
}
