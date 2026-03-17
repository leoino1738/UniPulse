import { useEffect, useState } from 'react'

// API status type — checking while we wait, then online or offline
type ApiStatus = 'checking' | 'online' | 'offline'

export default function App() {
  const [status, setStatus] = useState<ApiStatus>('checking')

  useEffect(() => {
    // Hit the FastAPI /health endpoint to confirm the backend is up
    fetch(`${import.meta.env.VITE_API_URL ?? 'http://localhost:8000'}/health`)
      .then((res) => setStatus(res.ok ? 'online' : 'offline'))
      .catch(() => setStatus('offline'))
  }, [])

  const statusStyles: Record<ApiStatus, { label: string; classes: string }> = {
    checking: { label: 'Checking...', classes: 'bg-yellow-100 text-yellow-800' },
    online:   { label: 'API Online',  classes: 'bg-green-100 text-green-800'   },
    offline:  { label: 'API Offline', classes: 'bg-red-100 text-red-800'       },
  }

  const { label, classes } = statusStyles[status]

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-6">
      <h1 className="text-5xl font-bold tracking-tight text-gray-900">UniPulse</h1>
      <p className="text-lg text-gray-500">AI-powered university study assistant</p>
      <span className={`px-4 py-2 rounded-full text-sm font-semibold ${classes}`}>
        {label}
      </span>
    </div>
  )
}
