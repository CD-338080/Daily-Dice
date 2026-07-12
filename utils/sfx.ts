'use client';

type SfxKind = 'roll' | 'land' | 'win' | 'claim' | 'nav';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const muted = localStorage.getItem('soundEnabled') === 'false';
  if (muted) return null;
  try {
    if (!audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function tone(
  ctx: AudioContext,
  {
    freq,
    duration,
    type = 'sine',
    gain = 0.08,
    startAt = 0,
    slideTo,
  }: {
    freq: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    startAt?: number;
    slideTo?: number;
  }
) {
  const t0 = ctx.currentTime + startAt;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo != null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + duration);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export function playSfx(kind: SfxKind) {
  const ctx = getCtx();
  if (!ctx) return;

  if (kind === 'nav') {
    tone(ctx, { freq: 380, duration: 0.05, type: 'triangle', gain: 0.035 });
    tone(ctx, { freq: 520, duration: 0.07, type: 'sine', gain: 0.03, startAt: 0.03 });
    return;
  }

  if (kind === 'roll') {
    tone(ctx, { freq: 180, duration: 0.08, type: 'triangle', gain: 0.05 });
    tone(ctx, { freq: 240, duration: 0.07, type: 'square', gain: 0.03, startAt: 0.05 });
    tone(ctx, { freq: 160, duration: 0.09, type: 'triangle', gain: 0.04, startAt: 0.1 });
    return;
  }

  if (kind === 'land') {
    tone(ctx, { freq: 220, duration: 0.12, type: 'sine', gain: 0.06, slideTo: 140 });
    return;
  }

  if (kind === 'win') {
    tone(ctx, { freq: 440, duration: 0.14, type: 'sine', gain: 0.07 });
    tone(ctx, { freq: 554, duration: 0.16, type: 'sine', gain: 0.06, startAt: 0.08 });
    tone(ctx, { freq: 659, duration: 0.22, type: 'triangle', gain: 0.07, startAt: 0.16 });
    tone(ctx, { freq: 880, duration: 0.28, type: 'sine', gain: 0.05, startAt: 0.28 });
    return;
  }

  if (kind === 'claim') {
    tone(ctx, { freq: 520, duration: 0.12, type: 'sine', gain: 0.06 });
    tone(ctx, { freq: 780, duration: 0.18, type: 'triangle', gain: 0.05, startAt: 0.1 });
  }
}
