import { fireEvent, render, screen } from '@testing-library/react-native';

import App from '../App';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

test('shows the greeting and which build is running', async () => {
  await render(<App />);

  expect(screen.getByText('Hei maailma')).toBeTruthy();
  expect(screen.getByTestId('version')).toHaveTextContent(/^Versio \S+ \(\S+\)$/);
  expect(screen.getByTestId('commit')).toHaveTextContent(/^Muutos \S+$/);
});

test('opens the licences and returns', async () => {
  await render(<App />);

  await fireEvent.press(screen.getByRole('button', { name: 'Lisenssit' }));
  expect(screen.getByText('EB Garamond')).toBeTruthy();
  expect(screen.getByText('Hanken Grotesk')).toBeTruthy();
  expect(screen.getByText(/react-native, /)).toBeTruthy();
  expect(screen.queryByText('Hei maailma')).toBeNull();

  await fireEvent.press(screen.getAllByRole('button', { name: 'Näytä lisenssi' })[0]!);
  expect(screen.getByText(/The EB Garamond Project Authors/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Piilota lisenssi' }));
  expect(screen.queryByText(/The EB Garamond Project Authors/)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Takaisin' }));
  expect(screen.getByText('Hei maailma')).toBeTruthy();
});
