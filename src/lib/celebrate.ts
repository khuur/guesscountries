/** Confetti in the colours of the page. Loaded only when there is something to celebrate. */
export async function celebrate(): Promise<void> {
  const { default: confetti } = await import('canvas-confetti')
  const shared = {
    particleCount: 70,
    spread: 65,
    startVelocity: 50,
    ticks: 220,
    colors: ['#ffce2e', '#4be08f', '#ffffff', '#1571c0', '#ff7d84'],
    disableForReducedMotion: true,
  }
  void confetti({ ...shared, angle: 60, origin: { x: 0, y: 0.75 } })
  void confetti({ ...shared, angle: 120, origin: { x: 1, y: 0.75 } })
}
