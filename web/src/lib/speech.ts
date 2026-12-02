import type { SpeechAccent, SpeechEngineMode } from '../types/vocabulary';

export interface SpeakOptions {
  rate?: number;
  volume?: number;
  voiceURI?: string;
  engine?: SpeechEngineMode;
  accent?: SpeechAccent;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export interface VoiceLike {
  name: string;
  lang: string;
  voiceURI: string;
}

let activeAudio: HTMLAudioElement | null = null;
let playbackToken = 0;

const dictAudioCache = new Map<string, string | null>();
const dictPendingRequests = new Map<string, Promise<string | null>>();

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (('speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined') ||
      typeof Audio !== 'undefined')
  );
}

function scoreVoice(voice: VoiceLike, accent: SpeechAccent): number {
  const nameLower = voice.name.toLowerCase();
  const langLower = voice.lang.toLowerCase();
  let score = 0;

  if (
    nameLower.includes('natural') ||
    nameLower.includes('online (natural)')
  ) {
    score += 120;
  }
  if (nameLower.includes('google')) {
    score += 90;
  }
  if (
    nameLower.includes('enhanced') ||
    nameLower.includes('premium') ||
    nameLower.includes('siri') ||
    nameLower.includes('samantha') ||
    nameLower.includes('karen') ||
    nameLower.includes('daniel') ||
    nameLower.includes('moira') ||
    nameLower.includes('serena') ||
    nameLower.includes('aria') ||
    nameLower.includes('jenny') ||
    nameLower.includes('guy') ||
    nameLower.includes('sonia')
  ) {
    score += 70;
  }

  if (langLower === accent.toLowerCase()) {
    score += 25;
  } else if (langLower.startsWith('en')) {
    score += 10;
  }

  const legacyRobotic = [
    'david',
    'zira',
    'mark',
    'hazel',
    'george',
    'susan',
  ];
  if (
    !nameLower.includes('natural') &&
    legacyRobotic.some((r) => nameLower.includes(r))
  ) {
    score -= 60;
  }

  return score;
}

export function rankEnglishVoices<T extends VoiceLike>(
  voices: readonly T[],
  accent: SpeechAccent = 'en-US'
): T[] {
  const english = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en')
  );
  const pool = english.length > 0 ? english : [...voices];
  return [...pool].sort(
    (a, b) => scoreVoice(b, accent) - scoreVoice(a, accent)
  );
}

export function getEnglishVoices(
  accent: SpeechAccent = 'en-US'
): SpeechSynthesisVoice[] {
  if (
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  ) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  return rankEnglishVoices(voices, accent);
}

export function stopSpeech(): void {
  playbackToken += 1;
  if (activeAudio) {
    try {
      activeAudio.onplaying = null;
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.removeAttribute('src');
      activeAudio.load();
    } catch {
      // Ignore audio cleanup errors
    }
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore browser speech cancellation errors
    }
  }
}

function sanitizeSpeechText(text: string): string {
  return text
    .replace(/[’‘`´]/g, "'")
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isSingleWord(text: string): boolean {
  return /^[a-zA-Z'-]+$/.test(text.trim());
}

function pickPreferredDictionaryUrl(
  entries: unknown,
  accent: SpeechAccent
): string | null {
  if (!Array.isArray(entries)) return null;

  const urls: string[] = [];
  for (const entry of entries) {
    const phonetics = (entry as { phonetics?: unknown })?.phonetics;
    if (!Array.isArray(phonetics)) continue;
    for (const ph of phonetics) {
      const audio = (ph as { audio?: unknown })?.audio;
      if (typeof audio === 'string' && audio.trim()) {
        const normalized = audio.startsWith('//')
          ? `https:${audio}`
          : audio.trim();
        urls.push(normalized);
      }
    }
  }

  if (urls.length === 0) return null;

  const tag = accent === 'en-GB' ? '-uk' : '-us';
  const preferred = urls.find((u) => u.toLowerCase().includes(tag));
  return preferred ?? urls[0];
}

export async function fetchDictionaryAudioUrl(
  text: string,
  accent: SpeechAccent = 'en-US'
): Promise<string | null> {
  const clean = sanitizeSpeechText(text);
  if (!isSingleWord(clean)) return null;

  const cacheKey = `${accent}:${clean.toLowerCase()}`;
  if (dictAudioCache.has(cacheKey)) {
    return dictAudioCache.get(cacheKey) ?? null;
  }

  if (dictPendingRequests.has(cacheKey)) {
    return dictPendingRequests.get(cacheKey)!;
  }

  const reqPromise = (async () => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2200);
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(
          clean.toLowerCase()
        )}`,
        { signal: controller.signal }
      );
      if (!res.ok) {
        dictAudioCache.set(cacheKey, null);
        return null;
      }
      const data: unknown = await res.json();
      const url = pickPreferredDictionaryUrl(data, accent);
      dictAudioCache.set(cacheKey, url);
      return url;
    } catch {
      dictAudioCache.set(cacheKey, null);
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      dictPendingRequests.delete(cacheKey);
    }
  })();

  dictPendingRequests.set(cacheKey, reqPromise);
  return reqPromise;
}

export function prefetchWordAudio(
  text: string,
  accent: SpeechAccent = 'en-US'
): void {
  if (typeof window === 'undefined' || !isSingleWord(sanitizeSpeechText(text))) {
    return;
  }
  void fetchDictionaryAudioUrl(text, accent);
}

export function buildGoogleTtsUrl(
  text: string,
  accent: SpeechAccent = 'en-US'
): string {
  const cleanText = sanitizeSpeechText(text);
  return `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(
    accent
  )}&q=${encodeURIComponent(cleanText)}`;
}

function playAudioUrl(
  url: string,
  rate: number,
  volume: number,
  token: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof Audio === 'undefined' || token !== playbackToken) {
      reject(new Error('Audio unavailable or superseded'));
      return;
    }

    const audio = new Audio(url);
    audio.setAttribute('referrerpolicy', 'no-referrer');
    audio.playbackRate = Math.min(2, Math.max(0.5, rate));
    audio.volume = Math.min(1, Math.max(0, volume));
    activeAudio = audio;

    let started = false;
    let settled = false;

    const cleanup = () => {
      window.clearTimeout(loadTimeout);
      audio.onplaying = null;
      audio.onended = null;
      audio.onerror = null;
      if (activeAudio === audio) {
        activeAudio = null;
      }
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      try {
        audio.pause();
      } catch {
        // Ignore pause error
      }
      reject(err);
    };

    const loadTimeout = window.setTimeout(() => {
      if (!started) {
        fail(new Error('Audio load timeout'));
      }
    }, 3500);

    audio.onplaying = () => {
      if (token !== playbackToken) {
        fail(new Error('Playback superseded'));
        return;
      }
      if (!started) {
        started = true;
        window.clearTimeout(loadTimeout);
        onStart?.();
      }
    };

    audio.onended = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (token === playbackToken) {
        onEnd?.();
      }
      resolve();
    };

    audio.onerror = () => {
      fail(new Error('Audio element error'));
    };

    const playResult = audio.play();
    if (playResult && typeof playResult.then === 'function') {
      playResult
        .then(() => {
          if (token !== playbackToken) {
            fail(new Error('Playback superseded'));
            return;
          }
          if (!started) {
            started = true;
            window.clearTimeout(loadTimeout);
            onStart?.();
          }
        })
        .catch(fail);
    }
  });
}

function speakWithBrowserVoice(
  text: string,
  token: number,
  options: SpeakOptions
): void {
  if (
    token !== playbackToken ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    options.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();

    const accent = options.accent ?? 'en-US';
    const utterance = new SpeechSynthesisUtterance(sanitizeSpeechText(text));
    utterance.lang = accent;
    utterance.rate = Math.min(2, Math.max(0.5, options.rate ?? 0.95));
    utterance.volume = Math.min(1, Math.max(0, options.volume ?? 1));

    const voices = getEnglishVoices(accent);
    if (options.voiceURI) {
      const matched = voices.find((v) => v.voiceURI === options.voiceURI);
      if (matched) utterance.voice = matched;
    } else if (voices.length > 0) {
      utterance.voice = voices[0];
    }

    utterance.onstart = () => {
      if (token === playbackToken) options.onStart?.();
    };
    utterance.onend = () => {
      if (token === playbackToken) options.onEnd?.();
    };
    utterance.onerror = () => {
      if (token === playbackToken) options.onError?.();
    };

    window.speechSynthesis.speak(utterance);
  } catch {
    if (token === playbackToken) options.onError?.();
  }
}

export function speakEnglish(text: string, options: SpeakOptions = {}): void {
  const clean = sanitizeSpeechText(text);
  if (!clean) {
    options.onEnd?.();
    return;
  }

  stopSpeech();
  const myToken = playbackToken;
  const engine = options.engine ?? 'natural';
  const accent = options.accent ?? 'en-US';
  const rate = options.rate ?? 0.95;
  const volume = options.volume ?? 1;

  if (engine === 'browser') {
    speakWithBrowserVoice(clean, myToken, options);
    return;
  }

  void (async () => {
    // Tier 1: Real Native Speaker Audio (Free Dictionary API) for single words
    if (isSingleWord(clean)) {
      const dictUrl = await fetchDictionaryAudioUrl(clean, accent);
      if (myToken !== playbackToken) return;
      if (dictUrl) {
        try {
          await playAudioUrl(
            dictUrl,
            rate,
            volume,
            myToken,
            options.onStart,
            options.onEnd
          );
          return;
        } catch {
          // Fall through to Tier 2
        }
      }
    }

    if (myToken !== playbackToken) return;

    // Tier 2: Natural Google TTS <audio> (great for patterns, phrasal verbs & fallback)
    try {
      const ttsUrl = buildGoogleTtsUrl(clean, accent);
      await playAudioUrl(
        ttsUrl,
        rate,
        volume,
        myToken,
        options.onStart,
        options.onEnd
      );
      return;
    } catch {
      // Fall through to Tier 3
    }

    if (myToken !== playbackToken) return;

    // Tier 3: Smart-ranked offline browser voice fallback
    speakWithBrowserVoice(clean, myToken, options);
  })();
}
