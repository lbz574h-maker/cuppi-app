let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, duration: number, type: OscillatorType = 'sine', gainPeak = 0.08, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap(enabled = true) {
  if (!enabled) return;
  tone(520, 0.08, 'sine', 0.05);
}

export function playMessage(enabled = true) {
  if (!enabled) return;
  tone(587.33, 0.09, 'triangle', 0.06, 0);
  tone(880, 0.12, 'triangle', 0.05, 0.06);
}

export function playTurn(enabled = true) {
  if (!enabled) return;
  tone(440, 0.1, 'sine', 0.06, 0);
  tone(659.25, 0.12, 'sine', 0.06, 0.07);
}

export function playSuccess(enabled = true) {
  if (!enabled) return;
  tone(523.25, 0.12, 'triangle', 0.07, 0);
  tone(659.25, 0.12, 'triangle', 0.07, 0.08);
  tone(783.99, 0.18, 'triangle', 0.08, 0.16);
  tone(1046.5, 0.28, 'sine', 0.07, 0.24);
}
