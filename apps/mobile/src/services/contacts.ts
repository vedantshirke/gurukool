/**
 * The phone's address book (G18), over expo-contacts (in Expo Go). Loaded lazily so nothing touches the native module
 * until the tutor opens the picker. One object so tests can replace it.
 */
import { normalizeIndianMobile } from '@gurukool/shared';
import { Linking } from 'react-native';

export type ContactsPermission = 'granted' | 'undetermined' | 'denied';
/** A contact with an Indian mobile: the first valid number wins, as E.164. */
export type PhoneContact = { id: string; name: string; phone: string };

const toPermission = (r: { status: string; granted: boolean }): ContactsPermission =>
  r.granted ? 'granted' : r.status === 'undetermined' ? 'undetermined' : 'denied';

/** Pure: keeps contacts with at least one Indian mobile, one row each, sorted by name. Exported for tests. */
export function toPhoneContacts(raw: { id?: string; fullName?: string | null; phones?: { number?: string }[] | null }[]): PhoneContact[] {
  const out: PhoneContact[] = [];
  raw.forEach((c, i) => {
    const phone = (c.phones ?? []).map((p) => normalizeIndianMobile(p.number ?? '')).find((n): n is string => !!n);
    const name = c.fullName?.trim();
    if (phone && name) out.push({ id: c.id ?? `c${i}`, name, phone });
  });
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export const contacts = {
  async permission(): Promise<ContactsPermission> {
    const C = await import('expo-contacts');
    return toPermission(await C.getPermissionsAsync());
  },
  async request(): Promise<ContactsPermission> {
    const C = await import('expo-contacts');
    return toPermission(await C.requestPermissionsAsync());
  },
  async list(): Promise<PhoneContact[]> {
    const C = await import('expo-contacts');
    const raw = await C.Contact.getAllDetails([C.ContactField.FULL_NAME, C.ContactField.PHONES] as const);
    return toPhoneContacts(raw as Parameters<typeof toPhoneContacts>[0]);
  },
  openSettings(): Promise<void> {
    return Linking.openSettings();
  },
};
