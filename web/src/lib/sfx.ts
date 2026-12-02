let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delaySec = 0
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + durationSec + 0.02);
  } catch {
    // Ignore autoplay/AudioContext restrictions
  }
}

export function playCorrectSfx(): void {
  playTone(587.33, 0.11, 'triangle', 0.07, 0);
  playTone(880.0, 0.18, 'triangle', 0.08, 0.08);
}

export function playWrongSfx(): void {
  playTone(220.0, 0.14, 'sawtooth', 0.05, 0);
  playTone(174.61, 0.22, 'sawtooth', 0.05, 0.11);
}

export function playStreakSfx(): void {
  playTone(523.25, 0.1, 'triangle', 0.07, 0);
  playTone(659.25, 0.1, 'triangle', 0.07, 0.07);
  playTone(783.99, 0.12, 'triangle', 0.08, 0.14);
  playTone(1046.5, 0.24, 'triangle', 0.09, 0.21);
}

export function playCompleteSfx(): void {
  playTone(523.25, 0.12, 'sine', 0.07, 0);
  playTone(659.25, 0.12, 'sine', 0.07, 0.1);
  playTone(783.99, 0.14, 'sine', 0.08, 0.2);
  playTone(1046.5, 0.32, 'sine', 0.09, 0.32);
}
