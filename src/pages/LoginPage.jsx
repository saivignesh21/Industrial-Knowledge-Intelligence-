import { useState } from 'react'
import { useAuth } from '../store/auth'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Zap, Lock, User, ArrowRight, Loader2 } from 'lucide-react'

export default function LoginPage() {
  const { login, demoLogin, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // login | register
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ username: '', password: '', email: '', full_name: '', role: 'engineer' })

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleDemo = async () => {
    setLoading(true)
    try {
      await demoLogin()
      toast.success('Logged in as Demo Engineer')
      navigate('/')
    } catch {
      toast.error('Backend not running — start the FastAPI server first')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(form.username, form.password)
        toast.success('Welcome back!')
      } else {
        await register(form)
        toast.success('Account created!')
      }
      navigate('/')
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
            <Zap size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">IntelliPlant AI</h1>
          <p className="text-slate-400 text-sm mt-1">Industrial Knowledge Intelligence Platform</p>
        </div>

        {/* Card */}
        <div className="card p-6 space-y-5">
          {/* Demo button */}
          <button
            onClick={handleDemo}
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Zap size={18} />}
            Quick Demo Access
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-800" />
            <span className="text-slate-500 text-xs">or sign in</span>
            <div className="flex-1 h-px bg-slate-800" />
          </div>

          {/* Tabs */}
          <div className="flex bg-slate-800 rounded-lg p-1">
            {['login', 'register'].map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-1.5 text-sm rounded-md font-medium transition-colors capitalize ${
                  mode === m ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Full Name</label>
                  <input className="input" placeholder="Dr. Rajan Kumar" value={form.full_name} onChange={e => set('full_name', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Email</label>
                  <input className="input" type="email" placeholder="engineer@plant.com" value={form.email} onChange={e => set('email', e.target.value)} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">Role</label>
                  <select className="input" value={form.role} onChange={e => set('role', e.target.value)}>
                    <option value="engineer">Engineer</option>
                    <option value="technician">Technician</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Username</label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input className="input pl-9" placeholder="username" value={form.username} onChange={e => set('username', e.target.value)} required />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input className="input pl-9" type="password" placeholder="••••••••" value={form.password} onChange={e => set('password', e.target.value)} required />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-2.5">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
              {mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
        </div>

        {/* Features */}
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          {['RAG-Powered Copilot', 'Knowledge Graph', 'Predictive Maintenance'].map(f => (
            <div key={f} className="bg-slate-900/50 rounded-lg p-3 border border-slate-800">
              <p className="text-xs text-slate-400">{f}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
