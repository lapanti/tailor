import type { Listening, SpeechEvents, SpeechOptions, SpeechProblem } from './speech';

/**
 * Talks to the browser directly. The package's own web version leaves its listeners on after each
 * session, so an old session could end a new one:
 * https://github.com/jamsch/expo-speech-recognition/issues/162
 */
type Recogniser = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  processLocally?: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

const LANGUAGE = 'en-GB';

const find = (): (new () => Recogniser) | undefined => {
  const scope = globalThis as unknown as Record<string, new () => Recogniser>;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
};

const problems: Record<string, SpeechProblem> = {
  'not-allowed': 'denied',
  'service-not-allowed': 'denied',
  'no-speech': 'nothing',
  'language-not-supported': 'language',
};

export const canListen = () => find() !== undefined;

export const canStayOnDevice = () => {
  const recogniser = find();
  return recogniser !== undefined && 'processLocally' in recogniser.prototype;
};

export function listen(options: SpeechOptions, events: SpeechEvents): Listening {
  const recogniser = new (find()!)();
  let over = false;
  let heard = '';
  const end = (problem: SpeechProblem) => {
    if (over) return;
    over = true;
    events.onEnd(heard ? null : problem);
  };
  recogniser.lang = LANGUAGE;
  recogniser.interimResults = true;
  recogniser.continuous = false;
  if (options.onlyOnDevice) recogniser.processLocally = true;
  recogniser.onresult = ({ results }) => {
    if (over) return;
    heard = Array.from(results, (result) => result[0]?.transcript ?? '')
      .join(' ')
      .trim();
    if (heard) events.onText(heard);
  };
  recogniser.onerror = ({ error }) => end(problems[error] ?? 'failed');
  recogniser.onend = () => end('nothing');
  try {
    recogniser.start();
  } catch {
    // The caller gets its handle before it hears of the failure.
    queueMicrotask(() => end('failed'));
  }
  return {
    stop: () => {
      if (!over) recogniser.stop();
    },
    cancel: () => {
      over = true;
      recogniser.abort();
    },
  };
}
