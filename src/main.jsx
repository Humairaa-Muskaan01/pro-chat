import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// NOTE: StrictMode removed intentionally — it double-mounts effects in dev,
// which causes WebSocket connections to be opened, closed, and reopened.
// This creates race conditions with STOMP's async lifecycle.
createRoot(document.getElementById('root')).render(<App />)
