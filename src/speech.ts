import { ExpoSpeechRecognitionModule as speech } from 'expo-speech-recognition';

export type SpeechProblem = 'denied' | 'nothing' | 'language' | 'failed';
export type SpeechEvents = {
  /** What has been heard so far. */
  onText: (text: string) => void;
  /** Comes once. The last `onText` has the words. */
  onEnd: (problem: SpeechProblem | null) => void;
};
export type SpeechOptions = {
  /** Names that the recogniser should expect. */
  hints: string[];
  /** Refuse to send the sound anywhere. */
  onlyOnDevice: boolean;
};
export type Listening = { stop: () => void; cancel: () => void };

export const LANGUAGE = 'en-GB';

const problems: Record<string, SpeechProblem> = {
  'not-allowed': 'denied',
  'service-not-allowed': 'denied',
  'no-speech': 'nothing',
  'speech-timeout': 'nothing',
  'language-not-supported': 'language',
};

export function canListen(): boolean {
  try {
    return speech.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export function canStayOnDevice(): boolean {
  try {
    return speech.supportsOnDeviceRecognition();
  } catch {
    return false;
  }
}

export function listen(options: SpeechOptions, events: SpeechEvents): Listening {
  let over = false;
  let heard = '';
  const listeners = [
    speech.addListener('result', ({ results }) => {
      const text = results[0]?.transcript ?? '';
      // Some phones end with an empty result after good ones.
      if (over || !text) return;
      heard = text;
      events.onText(text);
    }),
    speech.addListener('error', ({ error }) => end(problems[error] ?? 'failed')),
    speech.addListener('nomatch', () => end('nothing')),
    speech.addListener('end', () => end('nothing')),
  ];
  function end(problem: SpeechProblem) {
    if (over) return;
    over = true;
    for (const listener of listeners) listener.remove();
    events.onEnd(heard ? null : problem);
  }

  void (async () => {
    try {
      const permission = options.onlyOnDevice
        ? await speech.requestMicrophonePermissionsAsync()
        : await speech.requestPermissionsAsync();
      if (over) return;
      if (!permission.granted) return end('denied');
      speech.start({
        lang: LANGUAGE,
        interimResults: true,
        continuous: false,
        contextualStrings: options.hints.slice(0, 100),
        requiresOnDeviceRecognition: options.onlyOnDevice,
      });
    } catch {
      end('failed');
    }
  })();

  return {
    stop: () => {
      if (!over) speech.stop();
    },
    cancel: () => {
      if (over) return;
      over = true;
      for (const listener of listeners) listener.remove();
      speech.abort();
    },
  };
}
