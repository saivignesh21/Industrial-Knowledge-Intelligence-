import { useState, useRef, useEffect } from 'react'
import { queryAPI } from '../services/api'
import { Send, Loader2, Bot, User, FileText, Zap, ChevronDown, MessageSquareText } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CATEGORIES = ['general', 'maintenance', 'compliance', 'operations', 'safety', 'engineering']

const SUGGESTIONS = [
  { cat: 'Maintenance', q: 'What is the maintenance history of pump P-101?' },
  { cat: 'Compliance', q: 'What are OISD-118 requirements for gas detector calibration?' },
  { cat: 'Safety', q: 'What are LOTO procedures for confined space entry?' },
  { cat: 'Operations', q: 'Describe the startup procedure for Train A after a shutdown.' },
  { cat: 'Engineering', q: 'What are the design parameters for vessel V-301?' },
  { cat: 'Incident', q: 'What near-miss incidents involved heat exchangers in the last 2 years?' },
]

function Message({ msg }) {
  const isBot = msg.role === 'assistant'
  return (
    <div className={clsx('flex gap-3', isBot ? 'items-start' : 'items-start flex-row-reverse')}>
      <div className={clsx(
        'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
        isBot ? 'bg-blue-600' : 'bg-slate-700'
      )}>
        {isBot ? <Bot size={16} className="text-white" /> : <User size={16} className="text-white" />}
      </div>
      <div className={clsx('max-w-3xl', isBot ? '' : 'items-end flex flex-col')}>
        <div className={clsx(
          'rounded-2xl px-4 py-3 text-sm leading-relaxed',
          isBot
            ? 'bg-slate-800 text-slate-200 rounded-tl-sm'
            : 'bg-blue-600 text-white rounded-tr-sm'
        )}>
          {isBot && msg.loading ? (
            <div className="flex gap-1 items-center py-1">
              <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <div className="whitespace-pre-wrap">{msg.content}</div>
          )}
        </div>
        {/* Sources */}
        {isBot && msg.sources?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {msg.sources.slice(0, 4).map((s, i) => (
              <div key={i} className="flex items-center gap-1.5 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-400">
                <FileText size={11} className="text-blue-400" />
                <span className="truncate max-w-32">{s.filename || 'Document'}</span>
                <span className="text-emerald-400">{Math.round((s.relevance_score || 0.8) * 100)}%</span>
              </div>
            ))}
          </div>
        )}
        {/* Confidence */}
        {isBot && msg.confidence !== undefined && !msg.loading && (
          <div className="mt-1.5 flex items-center gap-2">
            <div className="text-xs text-slate-500">Confidence:</div>
            <div className={clsx('text-xs font-medium', msg.confidence >= 0.75 ? 'text-emerald-400' : msg.confidence >= 0.5 ? 'text-amber-400' : 'text-red-400')}>
              {Math.round(msg.confidence * 100)}%
            </div>
            <div className="text-xs text-slate-600">{msg.response_time_ms ? `${msg.response_time_ms}ms` : ''}</div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function CopilotPage() {
  const [messages, setMessages] = useState([{
    id: 0,
    role: 'assistant',
    content: "Hello! I'm IntelliPlant AI, your industrial knowledge copilot.\n\nI can answer questions about:\n• Equipment maintenance history & failure analysis\n• Safety procedures & LOTO requirements\n• Regulatory compliance (OISD, Factory Act, PESO)\n• Operating procedures & engineering parameters\n• Incident patterns & lessons learned\n\nUpload your plant documents first to unlock full AI-powered answers. How can I help you today?",
    sources: [],
  }])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [category, setCategory] = useState('general')
  const [equipFilter, setEquipFilter] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (question) => {
    const q = question || input.trim()
    if (!q || sending) return
    setInput('')

    const userMsg = { id: Date.now(), role: 'user', content: q }
    const loadingMsg = { id: Date.now() + 1, role: 'assistant', content: '', loading: true }
    setMessages(prev => [...prev, userMsg, loadingMsg])
    setSending(true)

    try {
      const history = messages.slice(-8).map(m => ({ role: m.role, content: m.content }))
      const { data } = await queryAPI.ask({
        question: q,
        query_type: category,
        equipment_filter: equipFilter || undefined,
        conversation_history: history,
      })
      setMessages(prev => prev.map(m =>
        m.id === loadingMsg.id
          ? { ...m, loading: false, content: data.answer, sources: data.sources, confidence: data.confidence, response_time_ms: data.response_time_ms }
          : m
      ))
    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === loadingMsg.id
          ? { ...m, loading: false, content: '⚠️ Could not connect to the backend. Please ensure the FastAPI server is running on port 8000.', sources: [] }
          : m
      ))
    } finally {
      setSending(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageSquareText size={20} className="text-blue-400" /> Expert Knowledge Copilot
          </h1>
          <p className="text-slate-400 text-xs mt-1">RAG-powered AI over your full plant document corpus</p>
        </div>
        {/* Filters */}
        <div className="flex items-center gap-2">
          <select value={category} onChange={e => setCategory(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-300 text-xs focus:outline-none focus:border-blue-500">
            {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </select>
          <input placeholder="Equipment tag (P-101)" value={equipFilter}
            onChange={e => setEquipFilter(e.target.value.toUpperCase())}
            className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-300 text-xs w-36 focus:outline-none focus:border-blue-500 placeholder-slate-600" />
        </div>
      </div>

      {/* Chat */}
      <div className="flex-1 overflow-y-auto card p-4 space-y-5 mb-4">
        {messages.map(msg => <Message key={msg.id} msg={msg} />)}
        <div ref={bottomRef} />
      </div>

      {/* Suggestions */}
      <div className="flex gap-2 overflow-x-auto pb-2 flex-shrink-0">
        {SUGGESTIONS.map((s, i) => (
          <button key={i} onClick={() => send(s.q)}
            className="flex-shrink-0 text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg px-3 py-1.5 transition-colors">
            <span className="text-blue-400">{s.cat}:</span> {s.q.slice(0, 35)}…
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex gap-3 mt-3 flex-shrink-0">
        <div className="flex-1 relative">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask about equipment, maintenance, safety procedures, compliance requirements..."
            rows={2}
            className="input resize-none pr-12 py-3 leading-relaxed"
          />
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            <Zap size={12} className="text-slate-600" />
            <span className="text-xs text-slate-600">Enter to send</span>
          </div>
        </div>
        <button onClick={() => send()} disabled={sending || !input.trim()}
          className="btn-primary px-5 flex items-center gap-2 self-end py-3">
          {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        </button>
      </div>
    </div>
  )
}
