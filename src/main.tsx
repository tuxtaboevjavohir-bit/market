// Старый адрес магазина ведёт на новый, где работают сервер и админка.
if (location.hostname === 'market-15o6.onrender.com') location.replace('https://gulmar.onrender.com/' + location.hash)

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import '@fontsource/onest/latin-400.css'
import '@fontsource/onest/cyrillic-400.css'
import '@fontsource/onest/cyrillic-ext-400.css'
import '@fontsource/onest/latin-500.css'
import '@fontsource/onest/cyrillic-500.css'
import '@fontsource/onest/cyrillic-ext-500.css'
import '@fontsource/onest/latin-600.css'
import '@fontsource/onest/cyrillic-600.css'
import '@fontsource/onest/cyrillic-ext-600.css'
import '@fontsource/onest/latin-700.css'
import '@fontsource/onest/cyrillic-700.css'
import '@fontsource/onest/cyrillic-ext-700.css'
import '@fontsource/unbounded/latin-500.css'
import '@fontsource/unbounded/cyrillic-500.css'
import '@fontsource/unbounded/cyrillic-ext-500.css'
import '@fontsource/unbounded/latin-600.css'
import '@fontsource/unbounded/cyrillic-600.css'
import '@fontsource/unbounded/cyrillic-ext-600.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
