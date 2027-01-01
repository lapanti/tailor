import { ExpoSpeechRecognitionModule as speech } from 'expo-speech-recognition';
import { Platform } from 'react-native';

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
  // iOS answers for the language of the phone and not for the one used here.
  if (Platform.OS === 'ios') return true;
  try {
    return speech.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export function canStayOnDevice(): boolean {
  // Before Android 13 the package only asks for it politely, and the sound may still be sent away.
  if (Platform.OS === 'android' && Number(Platform.Version) < 33) return false;
  try {
    return speech.supportsOnDeviceRecognition();
  } catch {
    return false;
  }
}

/** Settles when the recogniser has let go of the last session. */
let free: Promise<void> = Promise.resolve();

/** The 'end' of an old session arrives late and would otherwise end the next one. */
function waitForEnd() {
  free = new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      listener.remove();
      release();
      resolve();
    };
    const listener = speech.addListener('end', finish);
    const timer = setTimeout(finish, 1000);
  });
}

/** Lets music go on. */
function release() {
  if (Platform.OS !== 'ios') return;
  try {
    speech.setAudioSessionActiveIOS(false, { notifyOthersOnDeactivation: true });
  } catch {
    // Nothing was playing.
  }
}

export function listen(options: SpeechOptions, events: SpeechEvents): Listening {
  let over = false;
  let heard = '';
  let started = false;
  let listeners: { remove: () => void }[] = [];
  const attach = () => [
    speech.addListener('result', ({ results }) => {
      const text = results[0]?.transcript ?? '';
      // Some phones end with an empty result after good ones.
      if (over || !text) return;
      heard = text;
      events.onText(text);
    }),
    speech.addListener('error', ({ error }) => {
      if (over) return;
      waitForEnd();
      // The microphone was allowed already, so iOS means that it has no model for the language.
      const noModel = error === 'not-allowed' && options.onlyOnDevice;
      end(noModel ? 'language' : (problems[error] ?? 'failed'));
    }),
    speech.addListener('nomatch', () => {
      if (over) return;
      waitForEnd();
      end('nothing');
    }),
    speech.addListener('end', () => {
      release();
      end('nothing');
    }),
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
      await free;
      if (over) return;
      listeners = attach();
      started = true;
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
      if (!over && started) speech.stop();
    },
    cancel: () => {
      if (over) return;
      over = true;
      for (const listener of listeners) listener.remove();
      if (!started) return;
      waitForEnd();
      speech.abort();
    },
  };
}
