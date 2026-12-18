/**
 * The designed account (Sunita's Classes): what the mock store starts with and what `supabase/seed.sql` is generated
 * from (spec 100), so both data sources show the same tutor, batches and students. Values match the design canvas.
 */
import { Batch, Student, Tutor } from '../contracts';

export const DESIGNED_TUTOR = {
  id: 't1',
  name: 'Sunita Kulkarni',
  className: "Sunita's Classes",
  town: 'Baramati',
  phone: '+919822041410',
  upiVpa: 'sunita.k@okaxis',
  locale: 'en',
  plan: 'free',
  teaches: ['school'],
  onboardedAt: '2026-06-01T10:00:00+05:30',
} as const;

export const DESIGNED_BATCHES = [
  { id: 'b1', name: 'Evening Maths', days: ['mon', 'tue', 'wed', 'thu', 'fri'], startsAt: '17:00', endsAt: '18:30', monthlyFee: 1200_00, dueDay: 5, active: true },
  { id: 'b2', name: 'Morning Science', days: ['mon', 'wed', 'fri'], startsAt: '07:00', endsAt: '08:30', monthlyFee: 1500_00, dueDay: 5, active: true },
  { id: 'b3', name: 'English', days: ['sat', 'sun'], startsAt: '10:00', endsAt: '11:30', monthlyFee: 650_00, dueDay: 5, active: true },
];

const S = (id: string, batchId: string, name: string, parentName: string, phone: string, fee: number, roll: number) => ({
  id, batchId, name, parentName, parentPhone: phone, monthlyFee: fee, dueDay: 5, joinedOn: '2026-06-01', rollNo: roll, active: true,
  // Spec 102: a fixed pay-page token per designed student (s1 → SeedPayToks1), the same in the mock and seed.sql.
  payToken: `SeedPayToks${id.slice(1)}`,
});

export const DESIGNED_STUDENTS = [
  S('s1', 'b1', 'Riya Patil', 'Mrs. Patil', '+919850012345', 1200_00, 12),
  S('s2', 'b1', 'Om Pawar', 'Mrs. Anita Pawar', '+919850011273', 1000_00, 7),
  S('s3', 'b1', 'Tanvi Shinde', 'Mrs. Deepa Shinde', '+919011048291', 1200_00, 15),
  S('s4', 'b1', 'Sanika More', 'Mr. Sunil More', '+919922061034', 1200_00, 14),
  S('s5', 'b1', 'Arjun Kale', 'Mr. Kale', '+919850044556', 1000_00, 3),
  S('s6', 'b2', 'Aarav Deshmukh', 'Mrs. Kavita Deshmukh', '+919822041411', 1500_00, 1),
  S('s7', 'b3', 'Meera Jadhav', 'Mr. Prakash Jadhav', '+919730055812', 1200_00, 2),
];


/** Sunita's number: signs into the designed account (mock, and the local Supabase stack's test number). */
export const DESIGNED_PHONE = DESIGNED_TUTOR.phone;

/** The designed rows, parsed with the contracts (a contract change breaks here first). */
export function designedSeed(): { tutor: Tutor; batches: Batch[]; students: Student[] } {
  return {
    tutor: Tutor.parse(DESIGNED_TUTOR),
    batches: DESIGNED_BATCHES.map((b) => Batch.parse(b)),
    students: DESIGNED_STUDENTS.map((s) => Student.parse(s)),
  };
}
