import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const api = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '')

function ConnectionCheck() {
  const [status, setStatus] = useState<'checking' | 'ready' | 'offline'>('checking')

  async function check() {
    setStatus('checking')
    try {
      const response = await fetch(api + '/health', { signal: AbortSignal.timeout(8000) })
      if (!response.ok) throw new Error('API unavailable')
      const data = await response.json()
      setStatus(data.status === 'ok' && data.service === 'briefready-api' ? 'ready' : 'offline')
    } catch {
      setStatus('offline')
    }
  }

  useEffect(() => { void check() }, [])

  return (
    <main className="grid min-h-screen place-items-center bg-[#f6f8f7] p-6 text-slate-900">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="font-bold text-teal-700">BriefReady</p>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight">Connection check</h1>
        <p role="status" className="my-5 text-slate-700">
          {status === 'checking' ? 'Checking the API…' : status === 'ready'
            ? 'Backend connected'
            : 'Connection failed. Check the server and your frontend origin, then retry.'}
        </p>
        <code className="block break-all rounded-lg bg-slate-50 p-3 text-sm">{api}/health</code>
        <button onClick={check} disabled={status === 'checking'}
          className="mt-6 rounded-lg bg-teal-700 px-5 py-3 font-medium text-white hover:bg-teal-800 disabled:opacity-50">
          Check again
        </button>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<ConnectionCheck />)
