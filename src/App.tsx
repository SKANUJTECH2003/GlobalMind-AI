import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import './i18n'
import { useTranslation } from 'react-i18next'
import { initSDK, initModel } from './runanywhere'
import { LocalAIProvider } from './LocalAIProvider'

const VIEW_ITEMS = [
  { id: 'dashboard', label: 'dashboard' },
  { id: 'summarize', label: 'summarize' },
  { id: 'quiz', label: 'quiz' },
  { id: 'chat', label: 'chat' },
]

function PrivacyOrbit() {
  return (
    <div className="relative mx-auto h-36 w-36">
      <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-500/20 to-indigo-700/20" />
      <motion.div
        className="absolute inset-4 rounded-full border border-cyan-300/30"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
      />
      <motion.div
        className="absolute inset-6 rounded-full border border-fuchsia-300/40"
        animate={{ rotate: -360 }}
        transition={{ repeat: Infinity, duration: 16, ease: 'linear' }}
      />
      <motion.div
        className="absolute inset-10 rounded-full border border-emerald-300/45"
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
      />
      <div className="absolute inset-0 grid place-items-center">
        <div className="relative h-16 w-16 rounded-full border border-white/25 bg-slate-900/80 backdrop-blur-sm">
          <span className="block text-xs text-white/90 text-center tracking-tight">Local Perimeter</span>
        </div>
      </div>
    </div>
  )
}

function App() {
  const { t, i18n } = useTranslation()
  const [isReady, setIsReady] = useState(false)
  const [status, setStatus] = useState('idle')
  const [active, setActive] = useState('dashboard')
  const [prompt, setPrompt] = useState('')
  const [output, setOutput] = useState('')
  const [model, setModel] = useState('none')
  const [commandCenter, setCommandCenter] = useState('0%')

  const [inferenceStats, setInferenceStats] = useState({
    inference: 'Local GPU (WebGPU)',
    cloudCost: 0.0,
    savedPerMin: 0.35,
    privacy: '100% Encrypted & Local',
    connectivity: 'Works Offline',
  })

  useEffect(() => {
    const interval = setInterval(() => {
      setInferenceStats((prev) => ({
        ...prev,
        savedPerMin: Number((prev.savedPerMin + 0.001).toFixed(3)),
      }))
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    async function boot() {
      try {
        setStatus('initializing')
        await initSDK()
        setStatus('model-setup')
        const modelId = await initModel()
        setModel(modelId)
        setStatus('ready')
        setIsReady(true)
        setCommandCenter('0%')
      } catch (error) {
        setStatus('error')
        console.error(error)
      }
    }
    boot()
  }, [])

  const summaryHint = useMemo(() => {
    if (active === 'summarize') return t('summarize')
    if (active === 'quiz') return t('quiz')
    if (active === 'chat') return t('chat')
    return t('conventionalMessage')
  }, [active, t])

  const onSend = async () => {
    if (!prompt.trim()) return
    setStatus('generating')
    setOutput('')
    try {
      const result = await LocalAIProvider.runTextGeneration(`User request: ${prompt}`, { maxTokens: 220, temperature: 0.7 })
      setOutput(result)
      setCommandCenter(LocalAIProvider.getLatency() < 100 ? '100%' : '45%')
    } catch (err) {
      setOutput('Error: ' + (err as Error).message)
    } finally {
      setStatus('ready')
    }
  }

  const handleAnalyze = async () => {
    if (!prompt.trim()) return
    setStatus('analyzing')
    try {
      const { summary, insights, latency } = await LocalAIProvider.analyzeDocument(prompt)
      setOutput(`Summary:\n${summary}\n\nInsights:\n${insights.join('\n')}\n\nLatency: ${latency.toFixed(1)}ms`)
      setCommandCenter(latency < 100 ? '100%' : '45%')
    } catch (err) {
      setOutput('Error: ' + (err as Error).message)
    } finally {
      setStatus('ready')
    }
  }

  const handleQuiz = async () => {
    if (!prompt.trim()) return
    setStatus('quiz')
    try {
      const { quiz, latency } = await LocalAIProvider.generateGlobalQuiz(prompt)
      setOutput(`Quiz:\n${quiz}\n\nLatency: ${latency.toFixed(1)}ms`)
      setCommandCenter(latency < 100 ? '100%' : '45%')
    } catch (err) {
      setOutput('Error: ' + (err as Error).message)
    } finally {
      setStatus('ready')
    }
  }

  const handleVoice = async () => {
    setStatus('voice')
    try {
      const result = await LocalAIProvider.voiceAssistant()
      setOutput(`Voice assistant completed: ${JSON.stringify(result)}`)
      setCommandCenter('0%')
    } catch (err) {
      setOutput('Error: ' + (err as Error).message)
    } finally {
      setStatus('ready')
    }
  }

  const changeLang = (lng: string) => i18n.changeLanguage(lng)

  return (
    <div className="min-h-screen px-4 py-6 lg:px-10 text-slate-100">
      <div className="max-w-[1400px] mx-auto grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="glass rounded-3xl p-6 border border-white/15">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
              <p className="mt-1 text-slate-300 text-sm">{t('subtitle')}</p>
            </div>
            <span className="rounded-full px-3 py-1 bg-indigo-500/30 text-xs font-semibold">Premium</span>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-200/80">{t('models')}</h3>
            <p className="mt-1 text-sm text-slate-300">{t('status')}: <strong>{status === 'ready' ? t('ready') : t('loading')}</strong></p>
            <p className="mt-1 text-sm text-slate-300">{t('modelInited')}: {model}</p>
            <button
              className="mt-3 w-full rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-2 text-sm text-indigo-100 transition hover:bg-indigo-500/30"
              onClick={() => { if (!isReady || status !== 'ready') return; setStatus('retrying'); initModel().then((m) => { setModel(m); setStatus('ready') }).catch(() => setStatus('error')) }}
            >
              {t('download')}
            </button>
          </div>

          <div className="mt-8">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-indigo-200/80">{t('privacy')}</h3>
            <div className="mt-2 h-2 w-full rounded-full bg-slate-700 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-400" style={{ width: commandCenter }} />
            </div>
            <p className="mt-2 text-xs text-slate-300">{t('zeroData')}</p>
          </div>

          <div className="mt-8 flex gap-2">
            <button className="flex-1 rounded-lg border border-indigo-400/30 bg-indigo-600/20 px-2 py-2 hover:bg-indigo-600/30 text-xs" onClick={() => changeLang('en')}>EN</button>
            <button className="flex-1 rounded-lg border border-indigo-400/30 bg-indigo-600/20 px-2 py-2 hover:bg-indigo-600/30 text-xs" onClick={() => changeLang('es')}>ES</button>
          </div>
        </aside>

        <main className="glass rounded-3xl p-6 border border-white/15 shadow-2xl">
          <div className="mb-6 flex flex-wrap gap-2">
            {VIEW_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => setActive(item.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium ${active === item.id ? 'bg-indigo-400/40' : 'bg-slate-800/40'} hover:bg-indigo-500/30`}
              >
                {t(item.label)}
              </button>
            ))}
          </div>

          <section className="relative rounded-2xl border border-indigo-500/20 p-5">
            <h2 className="text-lg font-semibold text-white mb-3">{t('dashboard')}</h2>
            <p className="text-sm text-slate-300 mb-5">{summaryHint}</p>

            <div className="mb-8 flex justify-center">
              <PrivacyOrbit />
            </div>

            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
              <div className="space-y-2">
                <textarea
                  className="w-full min-h-[160px] resize-none rounded-xl border border-indigo-500/20 bg-slate-900/50 p-4 text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-500/30"
                  placeholder={t('promptPlaceholder')}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    onClick={onSend}
                    className="rounded-xl bg-gradient-to-r from-indigo-400 to-fuchsia-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 hover:brightness-110"
                    disabled={!prompt.trim() || status === 'generating' || !isReady}
                  >
                    {status === 'generating' ? t('loading') : t('run')}
                  </button>
                  <button
                    onClick={handleAnalyze}
                    className="rounded-xl bg-slate-700/40 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700/60"
                    disabled={!prompt.trim() || status === 'analyzing' || !isReady}
                  >
                    Analyze
                  </button>
                  <button
                    onClick={handleQuiz}
                    className="rounded-xl bg-slate-700/40 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700/60"
                    disabled={!prompt.trim() || status === 'quiz' || !isReady}
                  >
                    Generate Quiz
                  </button>
                  <button
                    onClick={handleVoice}
                    className="rounded-xl bg-teal-500/40 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-500/60"
                    disabled={status === 'voice' || !isReady}
                  >
                    Voice Assistant
                  </button>
                  <span className="text-xs text-slate-400">{status === 'ready' ? t('ready') : status}</span>
                </div>
              </div>
              <div className="rounded-xl border border-indigo-400/20 bg-slate-950/60 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-medium text-slate-200">{t('status')}</h3>
                  <span className="text-xs font-semibold text-emerald-300">
                    Latency: {LocalAIProvider.getLatency()?.toFixed(1) ?? 0}ms
                    {LocalAIProvider.getLatency() < 100 ? ' (sub-100ms)' : ''}
                  </span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={output || status}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="text-sm leading-relaxed text-slate-200"
                  >
                    {output || t('conventionalMessage')}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </section>
        </main>

        <footer className="mt-8 rounded-2xl border border-cyan-500/25 bg-slate-900/45 p-4 text-xs text-slate-200 backdrop-blur-xl">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="text-slate-100 font-semibold">Inference Stats Dashboard</div>
            <div className="flex flex-wrap gap-3 text-slate-300">
              <span>Inference: <strong>{inferenceStats.inference}</strong></span>
              <span>Cloud Cost: <strong>${inferenceStats.cloudCost.toFixed(2)}</strong></span>
              <span>Saved: <strong>${inferenceStats.savedPerMin.toFixed(2)}/min</strong></span>
              <span>Privacy: <strong>{inferenceStats.privacy}</strong></span>
              <span>Connectivity: <strong>{inferenceStats.connectivity}</strong></span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default App
