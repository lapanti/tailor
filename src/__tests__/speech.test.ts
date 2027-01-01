import { Platform } from 'react-native';

import { canListen, canStayOnDevice, listen } from '../speech';

type Listener = (event: Record<string, unknown>) => void;
const mockListeners = new Map<string, Set<Listener>>();
const mockNative = { start: jest.fn(), stop: jest.fn(), abort: jest.fn() };
jest.mock('expo-speech-recognition', () => ({
  ExpoSpeechRecognitionModule: {
    addListener: (name: string, listener: Listener) => {
      const all = mockListeners.get(name) ?? new Set();
      mockListeners.set(name, all.add(listener));
      return { remove: () => all.delete(listener) };
    },
    isRecognitionAvailable: () => false,
    supportsOnDeviceRecognition: () => true,
    requestPermissionsAsync: async () => ({ granted: true }),
    requestMicrophonePermissionsAsync: async () => ({ granted: true }),
    setAudioSessionActiveIOS: () => {},
    start: () => mockNative.start(),
    stop: () => mockNative.stop(),
    abort: () => mockNative.abort(),
  },
}));

const emit = (name: string, event = {}) =>
  [...(mockListeners.get(name) ?? [])].forEach((listener) => listener(event));
const settle = async () => {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
};
const begin = (onlyOnDevice = false) => {
  const events = { onText: jest.fn(), onEnd: jest.fn() };
  return { ...events, session: listen({ hints: [], onlyOnDevice }, events) };
};

const { OS, Version } = Platform;
const on = (os: string, version: number) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
};
beforeEach(() => {
  mockListeners.clear();
  jest.clearAllMocks();
});
afterEach(() => on(OS, Number(Version)));

test('the late end of a cancelled session does not end the next one', async () => {
  const first = begin();
  await settle();
  expect(mockNative.start).toHaveBeenCalledTimes(1);
  first.session.cancel();
  const second = begin();
  await settle();
  expect(mockNative.start).toHaveBeenCalledTimes(1);

  emit('error', { error: 'aborted' });
  emit('end');
  await settle();
  expect(mockNative.start).toHaveBeenCalledTimes(2);
  expect(first.onEnd).not.toHaveBeenCalled();
  expect(second.onEnd).not.toHaveBeenCalled();

  emit('result', { results: [{ transcript: 'left is 27' }] });
  emit('end');
  expect(second.onText).toHaveBeenCalledWith('left is 27');
  expect(second.onEnd).toHaveBeenCalledWith(null);
});

test('promises to stay on the device only when the phone can keep it', () => {
  on('android', 32);
  expect(canStayOnDevice()).toBe(false);
  on('android', 33);
  expect(canStayOnDevice()).toBe(true);
});

test('does not blame the microphone when iOS lacks the language', async () => {
  on('ios', 26);
  expect(canListen()).toBe(true);
  const { onEnd } = begin(true);
  await settle();
  emit('error', { error: 'not-allowed' });
  expect(onEnd).toHaveBeenCalledWith('language');
  emit('end');
});
