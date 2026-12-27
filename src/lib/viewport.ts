/**
 * Keeps --view-height and --view-top equal to the part of the page above the phone's keyboard.
 * Android can resize the page by itself (see the viewport tag in index.html), iPhones only report it here.
 */
export function followViewport(): void {
  const view = window.visualViewport
  if (!view) return
  const { style, dataset } = document.documentElement
  const update = () => {
    // Zoomed in with two fingers: the size on the screen changed, not the room for the game.
    if (view.scale > 1.01) return
    style.setProperty('--view-height', `${view.height}px`)
    style.setProperty('--view-top', `${view.offsetTop}px`)
    // Little room, almost always because the keyboard is open: the flag moves next to the hints.
    dataset.short = view.height < 230 ? 'very' : view.height < 330 ? 'more' : view.height < 512 ? 'yes' : ''
  }
  view.addEventListener('resize', update)
  view.addEventListener('scroll', update)
  update()
}
