/// <reference types="node" />
import { readFileSync } from 'node:fs';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import App from '../App';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

type Events = {
  onText: (text: string) => void;
  onEnd: (problem: 'nothing' | null) => void;
};
const mockSpeech = { available: false, events: [] as Events[], stop: jest.fn() };
jest.mock('../speech', () => ({
  canListen: () => mockSpeech.available,
  canStayOnDevice: () => false,
  listen: (_options: unknown, events: Events) => {
    mockSpeech.events.push(events);
    return { stop: () => mockSpeech.stop(), cancel: () => {} };
  },
}));

beforeEach(async () => {
  mockSpeech.available = false;
  mockSpeech.events = [];
  await AsyncStorage.clear();
});

const press = async (id: string) => fireEvent.press(screen.getByTestId(id));
const type = async (id: string, text: string) => fireEvent.changeText(screen.getByTestId(id), text);
/** Without a recogniser the same words can be written. */
const say = async (words: string) => {
  await press(screen.queryByTestId('talk') ? 'talk' : 'change');
  await type('said', words);
  await press('said-done');
};

async function start() {
  await render(<App />);
  await waitFor(() => screen.getByTestId('start'));
  await press('start');
}

test('goes from the feet to three suggestions with fields and buttons', async () => {
  await start();
  await press('feet-save');
  expect(screen.getByText(/length of at least one foot/)).toBeTruthy();
  await type('left-length', '27,0');
  await type('left-width', '10.1');
  await press('feet-save');

  await press('add-pair');
  await type('brand', 'Lestola');
  await type('model', 'Oxford');
  await type('size', '43');
  await press('fit-length-right');
  await press('fit-width-right');
  await press('pair-save');
  expect(screen.getByText('Lestola Oxford')).toBeTruthy();

  await press('see-shape');
  expect(screen.getByText('Based on a pair that fits you')).toBeTruthy();
  await press('find-shoes');
  await press('country-FI');
  await press('purpose-work');

  expect(screen.getAllByText('Not for me')).toHaveLength(3);
  expect(screen.getByTestId('demo')).toBeTruthy();
  expect(screen.getAllByText(/Same last as your Lestola Oxford/).length).toBeGreaterThan(0);
  expect(screen.getAllByText(/EU 43/).length).toBeGreaterThan(0);
});

test('fills the same fields from a sentence and asks whether it is right', async () => {
  await start();
  await say('Both feet are 27 long and 10.1 wide');
  expect(screen.getByTestId('left-length').props.value).toBe('27');
  expect(screen.getByTestId('right-width').props.value).toBe('10.1');
  expect(screen.getByText(/Did I get that right/)).toBeTruthy();

  await say('no, the left one is 27.5');
  expect(screen.getByTestId('left-length').props.value).toBe('27.5');
  expect(screen.getByTestId('right-length').props.value).toBe('27');
  await say('yes');

  await press('add-pair');
  await say('Lestola Oxford nine and a half, too narrow');
  await fireEvent.press(screen.getByRole('button', { name: 'UK' }));
  await press('yes');
  expect(screen.getByText('UK 9½')).toBeTruthy();
  expect(screen.getByText('Width: too narrow')).toBeTruthy();

  await press('see-shape');
  await press('find-shoes');
  await say('Finland');
  await press('yes');
  await say('I need new shoes for work');
  await press('yes');

  const names = () =>
    screen.getAllByTestId(/^shoe-/).map((one) => one.props.testID.replace('shoe-', ''));
  const [first, second, third] = names();
  await say('the second one is too expensive');
  expect(screen.getByText(/because of its price/)).toBeTruthy();
  await press('yes');
  expect(screen.getByTestId('note')).toHaveTextContent(/lower prices/);
  expect(names()[0]).toBe(first);
  expect(names()).not.toContain(second);
  expect(names()[2]).toBe(third);
});

test('changes nothing when a sentence is not fully understood', async () => {
  await start();
  await type('left-length', '27');
  await say('the left is not 28');
  expect(screen.getByTestId('left-length').props.value).toBe('27');
  expect(screen.getByText(/I changed nothing/)).toBeTruthy();
});

test('asks before the first time that speech may leave the device', async () => {
  mockSpeech.available = true;
  await start();
  await press('talk');
  expect(mockSpeech.events).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: 'Allow the speech service' }));
  expect(mockSpeech.events).toHaveLength(1);

  await waitFor(() => {
    mockSpeech.events[0]!.onText('left is 27 point 1 long');
    mockSpeech.events[0]!.onEnd(null);
    expect(screen.getByTestId('left-length').props.value).toBe('27.1');
  });
  await press('change');
  expect(mockSpeech.events).toHaveLength(2);
});

test('remembers the answers and can delete them', async () => {
  await start();
  await type('left-length', '27');
  await press('feet-save');
  await waitFor(async () => {
    expect(await AsyncStorage.getItem('tailor')).toContain('"length":270');
  });
  await press('see-shape');
  await press('find-shoes');
  await press('country-DE');
  await press('data');
  await press('show-saved');
  expect(screen.getByTestId('saved')).toHaveTextContent(/"length": 270/);
  await press('remove');
  await press('remove-yes');
  expect(screen.getByTestId('start')).toBeTruthy();
  await waitFor(async () => expect(await AsyncStorage.getItem('tailor')).toBeNull());
});

test('uses the user’s own list of shoes and says what is wrong with it', async () => {
  await start();
  await press('feet-later');
  await press('see-shape');
  await press('find-shoes');
  await press('country-DE');
  await press('data');
  await type('list', '{"lasts":[],"shoes":[]}');
  await press('use-list');
  expect(screen.getByTestId('mistake')).toHaveTextContent('shoes is empty.');
});

test('shows which build is running and the licences', async () => {
  await start();
  await press('feet-later');
  await press('see-shape');
  await press('find-shoes');
  await press('country-DE');
  await press('data');
  expect(screen.getByTestId('version')).toHaveTextContent(/^Version \S+ \(\S+\)$/);
  expect(screen.getByTestId('commit')).toHaveTextContent(/^Commit \S+$/);

  await press('licences');
  expect(screen.getByText('EB Garamond')).toBeTruthy();
  expect(screen.getByText(/react-native, /)).toBeTruthy();
  await fireEvent.press(screen.getAllByRole('button', { name: 'Show licence' })[0]!);
  expect(screen.getByText(/The EB Garamond Project Authors/)).toBeTruthy();
  await press('back');
  expect(screen.getByTestId('version')).toBeTruthy();
});

/** Answers everything that comes before the suggestions. */
async function toPurpose() {
  await start();
  await type('left-length', '27');
  await type('left-width', '10.1');
  await press('feet-save');
  await press('see-shape');
  await press('find-shoes');
  await press('country-FI');
}
const names = () =>
  screen.getAllByTestId(/^shoe-/).map((one) => one.props.testID.replace('shoe-', ''));

test('never replaces saved data that it could not read', async () => {
  await AsyncStorage.setItem('tailor', '{"version":1,"ready":true,"country":"FI"}');
  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('locked'));
  await render(<App />);
  await waitFor(() => screen.getByText(/can’t open your data/));
  expect(await AsyncStorage.getItem('tailor')).toContain('"country":"FI"');
  await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => screen.getByTestId('purpose-work'));
});

test('keeps a copy of saved data from another version', async () => {
  await AsyncStorage.setItem('tailor', '{"version":9}');
  await render(<App />);
  await waitFor(() => screen.getByTestId('start'));
  expect(await AsyncStorage.getItem('tailor-unreadable')).toBe('{"version":9}');
  expect(await AsyncStorage.getItem('tailor')).toBe('{"version":9}');
});

test('understands the answers to its own questions', async () => {
  await start();
  await say('27.1 long');
  await say('the left one');
  expect(screen.getByTestId('left-length').props.value).toBe('27.1');
  await press('yes');
  await press('add-pair');
  await say('Lestola Oxford nine, too narrow');
  await say('UK');
  await press('yes');
  expect(screen.getByText('UK 9')).toBeTruthy();
  await press('see-shape');
  await say('add another pair');
  await press('yes');
  expect(screen.getByTestId('brand')).toBeTruthy();
});

test('asks before it forgets what was filled in', async () => {
  await start();
  await press('feet-later');
  await press('add-pair');
  await type('brand', 'Kaarna');
  await press('back');
  await press('stay');
  expect(screen.getByTestId('brand').props.value).toBe('Kaarna');
  await press('back');
  await press('leave');
  expect(screen.getByTestId('add-pair')).toBeTruthy();
});

test('measuring later keeps what was measured', async () => {
  await start();
  await type('left-width', '10.1');
  await press('feet-later');
  await press('back');
  expect(screen.getByTestId('left-width').props.value).toBe('10.1');
});

test('the suggestions stay in place, and a hand closes the spoken question', async () => {
  await toPurpose();
  await press('purpose-work');
  await say('the second one is too expensive');
  await press('why-colour');
  expect(screen.queryByTestId('yes')).toBeNull();
  const before = names();
  await press(`shoe-${before[0]}`);
  await press('back');
  expect(names()).toEqual(before);
  expect(screen.getByTestId('note')).toBeTruthy();
  await say('too expensive');
  await say('the second one');
  expect(screen.getByText(/because of its price/)).toBeTruthy();
});

test('waits for the last word when the user is done talking', async () => {
  mockSpeech.available = true;
  await start();
  await press('talk');
  await fireEvent.press(screen.getByRole('button', { name: 'Allow the speech service' }));
  await act(async () => mockSpeech.events[0]!.onText('left is 27'));
  mockSpeech.stop.mockImplementationOnce(() => {
    mockSpeech.events[0]!.onText('left is 27.1');
    mockSpeech.events[0]!.onEnd(null);
  });
  await press('said-done');
  expect(screen.getByTestId('left-length').props.value).toBe('27.1');
});

test('suggests from the list in the instructions when it is pasted in', async () => {
  const document = readFileSync('docs/catalogue.md', 'utf8');
  const example = /```json\n([\s\S]*?)```/.exec(document)![1]!;
  await toPurpose();
  await press('data');
  await type('list', example);
  await press('use-list');
  expect(screen.getByText(/Your own list is in use/)).toBeTruthy();
  await press('back');
  await press('purpose-work');
  expect(names()).toHaveLength(1);
  expect(screen.queryByTestId('demo')).toBeNull();
});
