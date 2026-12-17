/** Batches and students on Supabase (spec 100). RLS scopes every query to the signed-in tutor. */
import { Batch, batchToRow, rowToBatch, rowToStudent, Student, studentToRow, type BatchRow, type StudentRow } from '@gurukool/shared';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { BatchRepository, StudentRepository } from '../types';
import { check, one, rows } from './result';

export function createSupabaseBatches(client: SupabaseClient): BatchRepository & { all(): Promise<Batch[]> } {
  const all = async () => rows(await client.from('batches').select('*').order('created_at').order('id'), 'batches').map((r) => rowToBatch(r as BatchRow));
  const find = async (id: string) => {
    const r = check(await client.from('batches').select('*').eq('id', id).maybeSingle<BatchRow>(), 'batch');
    if (!r) throw new Error(`No batch ${id}`);
    return rowToBatch(r);
  };
  return {
    all,
    // Like the mock: G16/G20 list only running batches.
    list: async () => (await all()).filter((b) => b.active),
    async create(input) {
      const { id: _id, active: _active, ...valid } = Batch.parse({ ...input, id: 'new', active: true });
      return rowToBatch(one(await client.from('batches').insert(batchToRow(valid)).select('*').single<BatchRow>(), 'create batch'));
    },
    async update(id, patch) {
      const current = await find(id);
      Batch.parse({ ...current, ...patch, id });
      if (Object.keys(batchToRow(patch)).length === 0) return current;
      return rowToBatch(one(await client.from('batches').update(batchToRow(patch)).eq('id', id).select('*').single<BatchRow>(), 'update batch'));
    },
  };
}

export function createSupabaseStudents(client: SupabaseClient): StudentRepository {
  const get = async (id: string) => {
    // Not a uuid (e.g. an id from the mock) → no such student, rather than a database error.
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const r = check(await client.from('students').select('*').eq('id', id).maybeSingle<StudentRow>(), 'student');
    return r ? rowToStudent(r) : null;
  };
  return {
    async list(filter) {
      let q = client.from('students').select('*').order('created_at').order('id');
      if (filter?.batchId) q = q.eq('batch_id', filter.batchId);
      return rows(await q, 'students').map((r) => rowToStudent(r as StudentRow));
    },
    get,
    async create(input) {
      const { id: _id, active: _active, ...valid } = Student.parse({ ...input, id: 'new', active: true });
      return rowToStudent(one(await client.from('students').insert(studentToRow(valid)).select('*').single<StudentRow>(), 'create student'));
    },
    async delete(id) {
      // delete_student checks the student is the caller's and removes dues, payments and notifications with it.
      check(await client.rpc('delete_student', { p_student_id: id }), 'delete student');
    },
    async update(id, patch) {
      const current = await get(id);
      if (!current) throw new Error(`No student ${id}`);
      Student.parse({ ...current, ...patch, id });
      if (Object.keys(studentToRow(patch)).length === 0) return current;
      return rowToStudent(one(await client.from('students').update(studentToRow(patch)).eq('id', id).select('*').single<StudentRow>(), 'update student'));
    },
  };
}
