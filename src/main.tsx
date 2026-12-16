import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Service worker: o app funciona offline e se atualiza sozinho a cada deploy.
registerSW({ immediate: true })
