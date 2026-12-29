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
    colors: ['#e5b04a', '#ec8145', '#6f8f4e', '#a5482c', '#f3d2b8', '#2f4a36'],
  }
  void confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.75 } })
  void confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.75 } })
}
