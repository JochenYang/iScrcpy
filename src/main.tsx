import React from 'react'
import ReactDOM from 'react-dom/client'
import { ThemeProvider } from './lib/theme'
import App from './App'
import { UiSoundsGate } from './lib/ui-sounds-gate'
import './styles/index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider defaultTheme="dark">
      <UiSoundsGate>
        <App />
      </UiSoundsGate>
    </ThemeProvider>
  </React.StrictMode>,
)
