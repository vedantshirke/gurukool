import { toPhoneContacts } from '../contacts';

describe('toPhoneContacts', () => {
  it('keeps contacts with an Indian mobile, first valid number wins, sorted by name', () => {
    expect(
      toPhoneContacts([
        { id: '1', fullName: 'Rekha Joshi', phones: [{ number: '020 2553 1234' }, { number: '098901 22654' }, { number: '+91 99999 00000' }] },
        { id: '2', fullName: 'Landline Only', phones: [{ number: '020 2553 9999' }] },
        { id: '3', fullName: 'No Phone', phones: [] },
        { id: '4', fullName: '  Anil Pawar ', phones: [{ number: '+91-90110-48291' }] },
        { id: '5', fullName: null, phones: [{ number: '9890122654' }] },
        { id: '6', fullName: 'US Friend', phones: [{ number: '+1 415 555 0100' }] },
      ]),
    ).toEqual([
      { id: '4', name: 'Anil Pawar', phone: '+919011048291' },
      { id: '1', name: 'Rekha Joshi', phone: '+919890122654' },
    ]);
  });
});
