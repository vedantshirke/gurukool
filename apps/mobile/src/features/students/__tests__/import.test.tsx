import { fireEvent, screen, waitFor } from 'expo-router/testing-library';

import { clock } from '@/services/clock';
import { contacts, type ContactsPermission } from '@/services/contacts';
import { DESIGN_NOW, seededStore } from '@/test-utils/feeFixtures';
import { renderApp } from '@/test-utils/renderApp';

const BOOK = [
  { id: 'a', name: 'Kavita Patil', phone: '+919822000111' },
  { id: 'b', name: 'Mrs. Deepa Shinde', phone: '+919011048291' }, // Tanvi's mother in the seed
  { id: 'c', name: 'Rohan Kulkarni', phone: '+919850000222' },
];
let perm: ContactsPermission;
beforeEach(() => {
  clock.setNow(DESIGN_NOW);
  perm = 'granted';
  jest.spyOn(contacts, 'permission').mockImplementation(async () => perm);
  jest.spyOn(contacts, 'request').mockImplementation(async () => (perm = 'granted'));
  jest.spyOn(contacts, 'list').mockResolvedValue(BOOK);
  jest.spyOn(contacts, 'openSettings').mockResolvedValue();
});
afterEach(() => {
  clock.reset();
  jest.restoreAllMocks();
});

describe('G18 contacts (AC-003.4)', () => {
  it('asks first; after allowing, lists contacts, marks existing parents, and adds one student per pick', async () => {
    perm = 'undetermined';
    const store = seededStore();
    const before = store.state.students.length;
    const batch = store.state.batches[0]!;
    await renderApp({ store, initialUrl: `/import-contacts?batchId=${batch.id}` });
    await fireEvent.press(await screen.findByRole('button', { name: 'Allow contacts' }));
    expect(await screen.findByText('Kavita Patil')).toBeTruthy();
    expect(screen.getByText('+91 90110 48291 · Already a parent here')).toBeTruthy();
    expect(screen.getByRole('button', { name: "Next: add children's names" })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText('Search contacts'), 'kav');
    expect(screen.queryByText('Rohan Kulkarni')).toBeNull();
    await fireEvent.press(screen.getByRole('checkbox', { name: /Kavita Patil/ }));
    await fireEvent.changeText(screen.getByLabelText('Search contacts'), '');
    await fireEvent.press(screen.getByRole('checkbox', { name: /Rohan Kulkarni/ }));
    expect(screen.getByText('2 selected')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: "Next: add 2 children's names" }));

    expect(await screen.findByText("Add children's names")).toBeTruthy();
    expect(screen.getByText(`2 parents · batch ${batch.name}. Fee ₹1,200/month from the batch.`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Add 2 students' }));
    expect(screen.getAllByText('Please fill this in.')).toHaveLength(2);
    expect(store.state.students).toHaveLength(before);

    const names = screen.getAllByLabelText("Child's name");
    await fireEvent.changeText(names[0]!, 'Ira Patil');
    await fireEvent.changeText(names[1]!, 'Om Kulkarni');
    await fireEvent.press(screen.getByRole('button', { name: 'Add 2 students' }));
    expect(await screen.findByText('2 students added.')).toBeTruthy();
    const added = store.state.students.slice(before);
    expect(added.map((s) => [s.name, s.parentName, s.parentPhone, s.batchId, s.monthlyFee, s.joinedOn])).toEqual([
      ['Ira Patil', 'Kavita Patil', '+919822000111', batch.id, batch.monthlyFee, '2026-11-18'],
      ['Om Kulkarni', 'Rohan Kulkarni', '+919850000222', batch.id, batch.monthlyFee, '2026-11-18'],
    ]);
  });

  it('denied: Open settings and Paste a list instead', async () => {
    perm = 'denied';
    await renderApp({ store: seededStore(), initialUrl: '/import-contacts' });
    expect(await screen.findByText(/Contacts access is off/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Open settings' }));
    expect(contacts.openSettings).toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Paste a list instead' }));
    expect(await screen.findByLabelText('Paste a list')).toBeTruthy();
  });

  it('removing a parent in the names step drops that student', async () => {
    const store = seededStore();
    const before = store.state.students.length;
    await renderApp({ store, initialUrl: '/import-contacts' });
    await fireEvent.press(await screen.findByRole('checkbox', { name: /Kavita Patil/ }));
    await fireEvent.press(screen.getByRole('checkbox', { name: /Rohan Kulkarni/ }));
    await fireEvent.press(screen.getByRole('button', { name: "Next: add 2 children's names" }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Remove Kavita Patil' }));
    await fireEvent.changeText(screen.getByLabelText("Child's name"), 'Om Kulkarni');
    await fireEvent.press(screen.getByRole('button', { name: 'Add 1 student' }));
    await waitFor(() => expect(store.state.students).toHaveLength(before + 1));
  });
});

describe('G18 paste (AC-003.5)', () => {
  it('shows found / skipped counts and creates the pasted students', async () => {
    const store = seededStore();
    const before = store.state.students.length;
    await renderApp({ store, initialUrl: '/import-contacts?source=paste' });
    await fireEvent.changeText(await screen.findByLabelText('Paste a list'), '1. Ishaan Joshi - Rekha Joshi - 98901 22654\nSara Khan, 9822 111 222\nCall Meena tomorrow\n');
    expect(screen.getByText('2 students found · 1 line without a mobile number')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Review' }));
    expect(await screen.findByDisplayValue('Ishaan Joshi')).toBeTruthy();
    expect(screen.getByDisplayValue('Rekha Joshi')).toBeTruthy();
    // Sara's line has no parent name: required before saving.
    await fireEvent.press(screen.getByRole('button', { name: 'Add 2 students' }));
    expect(screen.getByText('Please fill this in.')).toBeTruthy();
    await fireEvent.changeText(screen.getAllByLabelText("Parent's name")[1]!, 'Nazia Khan');
    await fireEvent.press(screen.getByRole('button', { name: 'Add 2 students' }));
    await waitFor(() => expect(store.state.students).toHaveLength(before + 2));
    expect(store.state.students.slice(before).map((s) => [s.name, s.parentName, s.parentPhone])).toEqual([
      ['Ishaan Joshi', 'Rekha Joshi', '+919890122654'],
      ['Sara Khan', 'Nazia Khan', '+919822111222'],
    ]);
  });
});
