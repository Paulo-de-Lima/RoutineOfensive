import { useEffect } from 'react'
import { STORAGE_KEY, useAppStore } from '@/store/appStore'
import { startClock } from '@/store/fxStore'

const THEME_COLORS = { light: '#f6f6f7', dark: '#0b0b0c' }

/** Aplica o tema (claro/escuro/sistema) e mantém a cor da barra do navegador em sintonia. */
export function useThemeEffect() {
  const theme = useAppStore((s) => s.settings.theme)
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
        if (theme === 'system') {
          const isDarkMeta = meta.getAttribute('media')?.includes('dark')
          meta.setAttribute('content', isDarkMeta ? THEME_COLORS.dark : THEME_COLORS.light)
        } else {
          meta.setAttribute('content', dark ? THEME_COLORS.dark : THEME_COLORS.light)
        }
      })
    }
    apply()
    if (theme !== 'system') return
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [theme])
}

/** Relógio do "hoje" e sincronização entre abas abertas do app. */
export function useAppLifecycle() {
  useEffect(() => startClock(), [])
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) void useAppStore.persist.rehydrate()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])
}

/** Efeitos globais do app (tema, relógio do dia e sincronização entre abas). */
export function useAppEffects() {
  useThemeEffect()
  useAppLifecycle()
}
