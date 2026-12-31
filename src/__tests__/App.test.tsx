import { fireEvent, render, screen } from '@testing-library/react-native';

import App from '../App';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

test('shows the greeting and which build is running', async () => {
  await render(<App />);

  expect(screen.getByText('Hello world')).toBeTruthy();
  expect(screen.getByTestId('version')).toHaveTextContent(/^Version \S+ \(\S+\)$/);
  expect(screen.getByTestId('commit')).toHaveTextContent(/^Commit \S+$/);
});

test('opens the licences and returns', async () => {
  await render(<App />);

  await fireEvent.press(screen.getByRole('button', { name: 'Licences' }));
  expect(screen.getByText('EB Garamond')).toBeTruthy();
  expect(screen.getByText('Hanken Grotesk')).toBeTruthy();
  expect(screen.getByText(/react-native, /)).toBeTruthy();
  expect(screen.queryByText('Hello world')).toBeNull();

  await fireEvent.press(screen.getAllByRole('button', { name: 'Show licence' })[0]!);
  expect(screen.getByText(/The EB Garamond Project Authors/)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Hide licence' }));
  expect(screen.queryByText(/The EB Garamond Project Authors/)).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByText('Hello world')).toBeTruthy();
});
