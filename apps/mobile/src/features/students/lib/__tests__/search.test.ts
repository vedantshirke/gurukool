import { matchesQuery } from '../search';

const s = { name: 'Aarav Deshmukh', parentName: 'Mrs. Kavita Deshmukh', parentPhone: '+919822041411' };

describe('matchesQuery (AC-003.1)', () => {
  it.each([
    ['', true],
    ['aarav', true],
    ['KAVITA', true],
    ['desh', true],
    ['98220', true],
    ['98220 41411', true],
    ['411', true],
    ['12', false],
    ['riya', false],
    ['55555', false],
  ])('%s → %s', (q, ok) => expect(matchesQuery(s, q)).toBe(ok));
  it('Devanagari names', () => expect(matchesQuery({ ...s, name: 'इशान जोशी' }, 'इशान')).toBe(true));
});
