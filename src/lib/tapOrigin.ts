/**
 * Origem do toque: guarda a distância do último toque até o centro da tela.
 * Os diálogos usam isso (--tap-dx/--tap-dy) para "nascer" de onde o dedo
 * tocou. Pelo teclado, a origem volta ao centro.
 */
export function trackTapOrigin(): void {
  const root = document.documentElement
  const set = (dx: number, dy: number) => {
    root.style.setProperty('--tap-dx', `${Math.round(dx)}px`)
    root.style.setProperty('--tap-dy', `${Math.round(dy)}px`)
  }
  window.addEventListener(
    'pointerdown',
    (e) => set(e.clientX - window.innerWidth / 2, e.clientY - window.innerHeight / 2),
    { capture: true, passive: true },
  )
  window.addEventListener('keydown', () => set(0, 0), { capture: true, passive: true })
}
