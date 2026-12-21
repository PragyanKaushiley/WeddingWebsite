import { createRoot } from 'react-dom/client'
import { ContentProvider } from './content/ContentProvider'
import App from './App'
import './styles/site.css'

// StrictMode is intentionally off: the drapes and portrait engines are imperative and
// are not safe to mount twice in development.
createRoot(document.getElementById('root')!).render(
  <ContentProvider>
    <App />
  </ContentProvider>,
)
