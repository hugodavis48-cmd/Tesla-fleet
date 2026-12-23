import confetti from 'canvas-confetti';

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Celebratory dual-cannon confetti burst for achieving a high score or match victory.
 */
export function fireHighScoreConfetti(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return;
  const colors = ['#f59e0b', '#fbbf24', '#ef4444', '#10b981', '#ffffff'];

  void confetti({
    particleCount: 75,
    spread: 68,
    startVelocity: 42,
    origin: { x: 0.22, y: 0.62 },
    angle: 60,
    colors,
    zIndex: 200,
  });

  void confetti({
    particleCount: 75,
    spread: 68,
    startVelocity: 42,
    origin: { x: 0.78, y: 0.62 },
    angle: 120,
    colors,
    zIndex: 200,
  });

  window.setTimeout(() => {
    void confetti({
      particleCount: 50,
      spread: 95,
      startVelocity: 32,
      origin: { x: 0.5, y: 0.38 },
      shapes: ['star', 'circle'],
      colors: ['#fbbf24', '#fde047', '#34d399', '#f87171'],
      zIndex: 200,
    });
  }, 240);
}

/**
 * Crisp upward coin-shower burst when a player claims a verified coin payout.
 */
export function firePayoutConfetti(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return;
  void confetti({
    particleCount: 65,
    spread: 70,
    startVelocity: 36,
    origin: { x: 0.5, y: 0.58 },
    colors: ['#10b981', '#34d399', '#f59e0b', '#fde047'],
    zIndex: 200,
  });
}

/**
 * Sparkle burst for claiming the 24-hour Daily Quest Check-In Bonus.
 */
export function fireDailyBonusConfetti(): void {
  if (typeof window === 'undefined' || prefersReducedMotion()) return;
  void confetti({
    particleCount: 70,
    spread: 80,
    startVelocity: 38,
    origin: { x: 0.5, y: 0.52 },
    colors: ['#818cf8', '#f59e0b', '#10b981', '#38bdf8', '#ffffff'],
    shapes: ['circle', 'square'],
    zIndex: 200,
  });
}
