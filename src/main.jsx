import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { Provider } from 'react-redux'
import { store } from './app/store.js'
import App from './App.jsx'
import GlobalPopup from './components/Popup.jsx'
import SplashScreen from './components/SplashScreen.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <HashRouter>
        <App />
        <GlobalPopup />
        <SplashScreen />
      </HashRouter>
    </Provider>
  </StrictMode>,
)
