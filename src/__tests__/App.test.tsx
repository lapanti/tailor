import { render, screen } from '@testing-library/react-native';

import App from '../App';

test('shows the greeting and which build is running', async () => {
  await render(<App />);

  expect(screen.getByText('Hei maailma')).toBeTruthy();
  expect(screen.getByTestId('version')).toHaveTextContent(/^Versio \S+ \(\S+\)$/);
  expect(screen.getByTestId('commit')).toHaveTextContent(/^Muutos \S+$/);
});
