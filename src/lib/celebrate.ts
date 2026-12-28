import { currentOptions } from './options'

/** Confetti in the colours of the page. Loaded only when there is something to celebrate, and the player likes it. */
export async function celebrate(): Promise<void> {
  if (!currentOptions().confetti) return
  const { default: confetti } = await import('canvas-confetti')
  const shared = {
    particleCount: 70,
    spread: 65,
    startVelocity: 50,
    ticks: 220,
    colors: ['#ffc72c', '#e2632f', '#2a9a94', '#a34fab', '#d9486f', '#7d9c33'],
  }
  void confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.75 } })
  void confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.75 } })
}
