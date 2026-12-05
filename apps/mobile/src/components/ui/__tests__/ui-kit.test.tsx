import '@/i18n';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { AttendanceRow, FeeRow, initials, Pills, StatusChip, ToggleRow } from '@/components/ui';

describe('UI kit (spec 000, T-9)', () => {
  it('initials take the first letter of the first two words', () => {
    expect(initials('Aarav Deshmukh')).toBe('AD');
    expect(initials('  riya  ')).toBe('R');
    expect(initials('सुनीता कुलकर्णी')).toBe('सक');
  });

  it('StatusChip shows the translated label, or an override', async () => {
    await render(<StatusChip status="claimed" />);
    expect(screen.getByText('Parent says paid')).toBeTruthy();
    await render(<StatusChip status="paid" label="Active" />);
    expect(screen.getByText('Active')).toBeTruthy();
  });

  it('FeeRow formats paise at the edge and reads as one button', async () => {
    const onPress = jest.fn();
    await render(<FeeRow name="Om Pawar" meta="Class 6" amount={1000_00} status="overdue" onPress={onPress} />);
    expect(screen.getByText('₹1,000')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Om Pawar.*Overdue/ }));
    expect(onPress).toHaveBeenCalled();
  });

  it('AttendanceRow marks present/absent; leave shows the chip, not toggles', async () => {
    const onChange = jest.fn();
    await render(<AttendanceRow name="Om Pawar" meta="Roll 7" mark="present" onChange={onChange} />);
    await fireEvent.press(screen.getByRole('radio', { name: 'Mark Om Pawar absent' }));
    expect(onChange).toHaveBeenCalledWith('absent');

    await render(<AttendanceRow name="Sanika More" meta="Roll 14" mark="leave" />);
    expect(screen.getByText('On leave')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('ToggleRow flips the whole row', async () => {
    const onChange = jest.fn();
    await render(<ToggleRow title="On the due day" value={false} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('switch', { name: /On the due day/ }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('Pills: single replaces, multi toggles', async () => {
    const opts = [
      { value: 'mon', label: 'Mon' },
      { value: 'tue', label: 'Tue' },
    ];
    const single = jest.fn();
    await render(<Pills options={opts} selected={['mon']} onChange={single} />);
    await fireEvent.press(screen.getByRole('radio', { name: /Tue/ }));
    expect(single).toHaveBeenCalledWith(['tue']);

    const multi = jest.fn();
    await render(<Pills options={opts} selected={['mon']} onChange={multi} multi />);
    await fireEvent.press(screen.getByRole('checkbox', { name: /Mon/ }));
    expect(multi).toHaveBeenCalledWith([]);
    await fireEvent.press(screen.getByRole('checkbox', { name: /Tue/ }));
    expect(multi).toHaveBeenCalledWith(['mon', 'tue']);
  });
});
