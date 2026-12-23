export type AudioFeedbackVariant =
  | 'default'
  | 'deposit'
  | 'order'
  | 'wrap'
  | 'jackpot'
  | 'drop_investment'
  | 'drop_staking'
  | 'drop_aptf'
  | 'drop_engagement';

export type DropSoundCategory = 'investment' | 'staking' | 'aptf' | 'engagement';

const AUDIO_PREF_KEY = 'apex_tesla_audio_enabled';
const DROP_AUDIO_PREF_KEY = 'apex_tesla_drop_audio_enabled';

let sharedAudioContext: AudioContext | null = null;
let lastPlayedTimestamp = 0;
let lastDropPlayedTimestamp = 0;
let audioUnlockedByUser = false;
let unlockListenersAttached = false;

interface ToneStep {
  frequency: number;
  delaySec: number;
  durationSec: number;
  peakGain: number;
  type: OscillatorType;
  sweepToFrequency?: number;
}

const SOUND_PATTERNS: Record<AudioFeedbackVariant, ToneStep[]> = {
  default: [
    { frequency: 587.33, delaySec: 0, durationSec: 0.11, peakGain: 0.045, type: 'sine' },
    { frequency: 880.0, delaySec: 0.065, durationSec: 0.18, peakGain: 0.055, type: 'triangle' },
  ],
  deposit: [
    { frequency: 523.25, delaySec: 0, durationSec: 0.1, peakGain: 0.045, type: 'sine' },
    { frequency: 659.25, delaySec: 0.06, durationSec: 0.11, peakGain: 0.05, type: 'sine' },
    { frequency: 1046.5, delaySec: 0.125, durationSec: 0.22, peakGain: 0.055, type: 'triangle' },
  ],
  order: [
    { frequency: 440.0, delaySec: 0, durationSec: 0.1, peakGain: 0.045, type: 'triangle' },
    { frequency: 659.25, delaySec: 0.07, durationSec: 0.13, peakGain: 0.05, type: 'sine' },
    { frequency: 880.0, delaySec: 0.14, durationSec: 0.2, peakGain: 0.05, type: 'sine' },
  ],
  wrap: [
    { frequency: 659.25, delaySec: 0, durationSec: 0.11, peakGain: 0.04, type: 'sine' },
    { frequency: 783.99, delaySec: 0.06, durationSec: 0.12, peakGain: 0.045, type: 'triangle' },
    { frequency: 1174.66, delaySec: 0.12, durationSec: 0.22, peakGain: 0.05, type: 'sine' },
  ],
  jackpot: [
    { frequency: 523.25, delaySec: 0, durationSec: 0.09, peakGain: 0.045, type: 'triangle' },
    { frequency: 659.25, delaySec: 0.055, durationSec: 0.1, peakGain: 0.05, type: 'triangle' },
    { frequency: 783.99, delaySec: 0.11, durationSec: 0.11, peakGain: 0.05, type: 'sine' },
    { frequency: 1046.5, delaySec: 0.17, durationSec: 0.26, peakGain: 0.06, type: 'sine' },
  ],
  // New 3D Live Drop Sounds — distinct harmonic signatures per synchronized ecosystem
  drop_investment: [
    { frequency: 261.63, delaySec: 0, durationSec: 0.14, peakGain: 0.036, type: 'triangle', sweepToFrequency: 293.66 },
    { frequency: 523.25, delaySec: 0.035, durationSec: 0.14, peakGain: 0.042, type: 'sine' },
    { frequency: 783.99, delaySec: 0.09, durationSec: 0.16, peakGain: 0.045, type: 'sine' },
    { frequency: 1318.51, delaySec: 0.15, durationSec: 0.24, peakGain: 0.035, type: 'triangle' },
  ],
  drop_staking: [
    { frequency: 293.66, delaySec: 0, durationSec: 0.12, peakGain: 0.034, type: 'sine', sweepToFrequency: 369.99 },
    { frequency: 587.33, delaySec: 0.04, durationSec: 0.13, peakGain: 0.042, type: 'triangle' },
    { frequency: 880.0, delaySec: 0.095, durationSec: 0.18, peakGain: 0.045, type: 'sine' },
    { frequency: 1174.66, delaySec: 0.15, durationSec: 0.22, peakGain: 0.035, type: 'sine' },
  ],
  drop_aptf: [
    { frequency: 329.63, delaySec: 0, durationSec: 0.1, peakGain: 0.035, type: 'triangle' },
    { frequency: 659.25, delaySec: 0.045, durationSec: 0.12, peakGain: 0.045, type: 'sine' },
    { frequency: 987.77, delaySec: 0.095, durationSec: 0.14, peakGain: 0.046, type: 'sine' },
    { frequency: 1661.22, delaySec: 0.145, durationSec: 0.24, peakGain: 0.036, type: 'triangle' },
  ],
  drop_engagement: [
    { frequency: 783.99, delaySec: 0, durationSec: 0.09, peakGain: 0.038, type: 'sine' },
    { frequency: 987.77, delaySec: 0.055, durationSec: 0.1, peakGain: 0.042, type: 'sine' },
    { frequency: 1174.66, delaySec: 0.11, durationSec: 0.12, peakGain: 0.044, type: 'triangle' },
    { frequency: 1567.98, delaySec: 0.165, durationSec: 0.2, peakGain: 0.035, type: 'sine' },
  ],
};

export const isAudioFeedbackEnabled = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREF_KEY);
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
};

export const setAudioFeedbackEnabled = (enabled: boolean): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
};

export const isDropSoundEnabled = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(DROP_AUDIO_PREF_KEY);
    if (raw === 'false' || raw === '0') return false;
    return true;
  } catch {
    return true;
  }
};

export const setDropSoundEnabled = (enabled: boolean): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DROP_AUDIO_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
};

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
};

export const attachAudioUnlockListeners = (): void => {
  if (typeof window === 'undefined' || unlockListenersAttached) return;
  unlockListenersAttached = true;

  const unlock = () => {
    audioUnlockedByUser = true;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
};

if (typeof window !== 'undefined') {
  attachAudioUnlockListeners();
}

export const unlockAndResumeAudio = (): void => {
  audioUnlockedByUser = true;
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  } catch {
    // non-fatal
  }
};

const playToneSteps = (ctx: AudioContext, steps: ToneStep[], pitchScale = 1): void => {
  const startTime = ctx.currentTime + 0.01;
  steps.forEach((step) => {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    const baseFreq = step.frequency * pitchScale;

    osc.type = step.type;
    osc.frequency.setValueAtTime(baseFreq, startTime + step.delaySec);
    if (step.sweepToFrequency) {
      osc.frequency.exponentialRampToValueAtTime(
        step.sweepToFrequency * pitchScale,
        startTime + step.delaySec + step.durationSec
      );
    }

    gainNode.gain.setValueAtTime(0.0001, startTime + step.delaySec);
    gainNode.gain.exponentialRampToValueAtTime(
      step.peakGain,
      startTime + step.delaySec + 0.015
    );
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      startTime + step.delaySec + step.durationSec
    );

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(startTime + step.delaySec);
    osc.stop(startTime + step.delaySec + step.durationSec + 0.025);
  });
};

export const inferAudioVariantFromMessage = (message: string): AudioFeedbackVariant => {
  const lower = message.toLowerCase();
  if (lower.includes('winner') || lower.includes('jackpot') || lower.includes('unlocked') || lower.includes('activated')) {
    return 'jackpot';
  }
  if (lower.includes('deposit') || lower.includes('credited') || lower.includes('vault')) {
    return 'deposit';
  }
  if (lower.includes('wrap') || lower.includes('studio') || lower.includes('ppf')) {
    return 'wrap';
  }
  if (
    lower.includes('order') ||
    lower.includes('checkout') ||
    lower.includes('invoice') ||
    lower.includes('booked') ||
    lower.includes('purchased') ||
    lower.includes('reserved')
  ) {
    return 'order';
  }
  return 'default';
};

export const playSuccessSound = (variant: AudioFeedbackVariant = 'default'): void => {
  if (typeof window === 'undefined') return;
  if (!isAudioFeedbackEnabled()) return;

  const nowMs = Date.now();
  if (nowMs - lastPlayedTimestamp < 120) return;
  lastPlayedTimestamp = nowMs;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const triggerPattern = () => {
      const steps = SOUND_PATTERNS[variant] || SOUND_PATTERNS.default;
      playToneSteps(ctx, steps, 1);
    };

    if (ctx.state === 'suspended') {
      void ctx.resume().then(triggerPattern).catch(() => {});
    } else {
      triggerPattern();
    }
  } catch {
    // Non-fatal on restricted audio environments
  }
};

export const playDropSound = (
  category: DropSoundCategory,
  options?: { fromUserAction?: boolean }
): void => {
  if (typeof window === 'undefined') return;
  if (!isAudioFeedbackEnabled() || !isDropSoundEnabled()) return;

  const nowMs = Date.now();
  if (nowMs - lastDropPlayedTimestamp < 260) return;
  lastDropPlayedTimestamp = nowMs;

  if (options?.fromUserAction) {
    audioUnlockedByUser = true;
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    // Avoid triggering browser autoplay warnings on background auto-drops before first gesture
    if (!audioUnlockedByUser && ctx.state === 'suspended') return;

    const variantMap: Record<DropSoundCategory, AudioFeedbackVariant> = {
      investment: 'drop_investment',
      staking: 'drop_staking',
      aptf: 'drop_aptf',
      engagement: 'drop_engagement',
    };
    const steps = SOUND_PATTERNS[variantMap[category]] || SOUND_PATTERNS.drop_investment;
    // Subtle organic pitch modulation (+/- 2%) so unlimited drops feel rich and non-repetitive
    const pitchScale = 0.985 + Math.random() * 0.03;

    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => playToneSteps(ctx, steps, pitchScale)).catch(() => {});
    } else {
      playToneSteps(ctx, steps, pitchScale);
    }
  } catch {
    // Non-fatal on restricted audio environments
  }
};

export const playWheelTickSound = (): void => {
  if (typeof window === 'undefined') return;
  if (!isAudioFeedbackEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const trigger = () => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(820, ctx.currentTime);
      gain.gain.setValueAtTime(0.045, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // Non-fatal
  }
};

export const playRewardSound = (): void => {
  playSuccessSound('jackpot');
};

// Custom High-Score Fanfare: bright ascending synth-brass arpeggio with celebratory shimmer chord
export const playHighScoreFanfare = (): void => {
  if (typeof window === 'undefined' || !isAudioFeedbackEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const steps: ToneStep[] = [
      { frequency: 523.25, delaySec: 0, durationSec: 0.11, peakGain: 0.055, type: 'triangle' },
      { frequency: 659.25, delaySec: 0.08, durationSec: 0.11, peakGain: 0.055, type: 'triangle' },
      { frequency: 783.99, delaySec: 0.16, durationSec: 0.12, peakGain: 0.06, type: 'triangle' },
      { frequency: 1046.5, delaySec: 0.25, durationSec: 0.34, peakGain: 0.065, type: 'sawtooth', sweepToFrequency: 1060 },
      { frequency: 1318.51, delaySec: 0.28, durationSec: 0.38, peakGain: 0.045, type: 'sine' },
      { frequency: 1567.98, delaySec: 0.32, durationSec: 0.42, peakGain: 0.04, type: 'sine' },
    ];
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => playToneSteps(ctx, steps, 1)).catch(() => {});
    } else {
      playToneSteps(ctx, steps, 1);
    }
  } catch {
    // non-fatal
  }
};

// Custom Payout Coin Cascade: crisp metallic double-chime coin drop
export const playPayoutCoinSound = (): void => {
  if (typeof window === 'undefined' || !isAudioFeedbackEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const steps: ToneStep[] = [
      { frequency: 987.77, delaySec: 0, durationSec: 0.09, peakGain: 0.05, type: 'sine' },
      { frequency: 1318.51, delaySec: 0.065, durationSec: 0.14, peakGain: 0.055, type: 'triangle' },
      { frequency: 1760.0, delaySec: 0.14, durationSec: 0.2, peakGain: 0.042, type: 'sine' },
      { frequency: 2093.0, delaySec: 0.21, durationSec: 0.24, peakGain: 0.035, type: 'sine' },
    ];
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => playToneSteps(ctx, steps, 1)).catch(() => {});
    } else {
      playToneSteps(ctx, steps, 1);
    }
  } catch {
    // non-fatal
  }
};

// Custom Daily Check-In Bonus Chime: uplifting reward chest unlock chord
export const playDailyBonusSound = (): void => {
  if (typeof window === 'undefined' || !isAudioFeedbackEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const steps: ToneStep[] = [
      { frequency: 440.0, delaySec: 0, durationSec: 0.12, peakGain: 0.045, type: 'sine' },
      { frequency: 554.37, delaySec: 0.06, durationSec: 0.13, peakGain: 0.05, type: 'triangle' },
      { frequency: 659.25, delaySec: 0.12, durationSec: 0.15, peakGain: 0.052, type: 'triangle' },
      { frequency: 880.0, delaySec: 0.19, durationSec: 0.28, peakGain: 0.055, type: 'sine' },
      { frequency: 1108.73, delaySec: 0.24, durationSec: 0.3, peakGain: 0.035, type: 'sine' },
    ];
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => playToneSteps(ctx, steps, 1)).catch(() => {});
    } else {
      playToneSteps(ctx, steps, 1);
    }
  } catch {
    // non-fatal
  }
};

