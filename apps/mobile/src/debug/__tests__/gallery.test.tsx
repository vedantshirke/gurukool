import '@/i18n';

import { render, screen } from '@testing-library/react-native';

import { GalleryScreen } from '../GalleryScreen';

it('gallery renders every UI-kit section (AC-000.7)', async () => {
  await render(<GalleryScreen />);
  for (const title of ['Text styles', 'Button — kinds × states', 'Status chip', 'Avatar', 'Fee row — every status', 'Attendance row', 'Toggle row', 'Field', 'Pills — single and multi', 'Sheet (standalone)']) {
    expect(screen.getByText(title)).toBeTruthy();
  }
});
