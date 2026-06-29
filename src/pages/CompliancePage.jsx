import { useState, useEffect } from 'react'
import { complianceAPI } from '../services/api'
import toast from 'react-hot-toast'
import { ShieldCheck, Plus, AlertTriangle, CheckCircle2, Clock, RefreshCw, Download, X } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts'
import clsx from 'clsx'

const STATUS_CONFIG = {
  compliant: { label: 'Compliant', color: 'text-emerald-400', bg: 'bg-emerald-900/30 border-emerald-700', icon: CheckCircle2 },
  gap: { label: 'Gap', color: 'text-red-400', bg: 'bg-red-900/30 border-red-700', icon: AlertTriangle },
  under_review: { label: 'Under Review', color: 'text-amber-400', bg: 'bg-amber-900/30 border-amber-700', icon: Clock },
}

const REGULATIONS = ['Factory Act 1948', 'OISD-118', 'OISD-116', 'OISD-GDN-150', 'PESO', 'IS 2148', 'DGMS', 'Environment Protection Act', 'Other']

function NewItemModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({
    regulation: 'Factory Act 1948', clause: '', requirement: '',
    current_status: 'under_review', gap_description: '',
    corrective_action: '', responsible_person: '', risk_level: 'medium', due_date: '',
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const save = async () => {
    if (!form.requirement) return toast.error('Requirement is required')
    setSaving(true)
    try {
      await complianceAPI.create(form)
      toast.success('Compliance item added')
      onSuccess(); onClose()
    } catch { toast.error('Failed to create item') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card w-full max-w-xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Add Compliance Requirement</h2>
          <button onClick={onClose}><X size={18} className="text-slate-400" /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Regulation</label>
            <select value={form.regulation} onChange={e => set('regulation', e.target.value)} className="input text-sm">
              {REGULATIONS.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Clause/Section</label>
            <input value={form.clause} onChange={e => set('clause', e.target.value)}
              placeholder="e.g. Section 31, Clause 6.2" className="input text-sm" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-slate-400 mb-1 block">Requirement *</label>
            <textarea value={form.requirement} onChange={e => set('requirement', e.target.value)}
              rows={2} placeholder="Describe the compliance requirement..." className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Status</label>
            <select value={form.current_status} onChange={e => set('current_status', e.target.value)} className="input text-sm">
              <option value="compliant">Compliant</option>
              <option value="gap">Gap</option>
              <option value="under_review">Under Review</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Risk Level</label>
            <select value={form.risk_level} onChange={e => set('risk_level', e.target.value)} className="input text-sm">
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          {form.current_status === 'gap' && (
            <div className="col-span-2">
              <label className="text-xs text-slate-400 mb-1 block">Gap Description</label>
              <textarea value={form.gap_description} onChange={e => set('gap_description', e.target.value)}
                rows={2} className="input text-sm" placeholder="Describe the compliance gap..." />
            </div>
          )}
          <div className="col-span-2">
            <label className="text-xs text-slate-400 mb-1 block">Corrective Action</label>
            <textarea value={form.corrective_action} onChange={e => set('corrective_action', e.target.value)}
              rows={2} className="input text-sm" placeholder="Action plan to achieve/maintain compliance..." />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Responsible Person</label>
            <input value={form.responsible_person} onChange={e => set('responsible_person', e.target.value)}
              placeholder="Name / Role" className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Due Date</label>
            <input type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)} className="input text-sm" />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {saving ? <RefreshCw size={16} className="animate-spin" /> : <Plus size={16} />} Add Item
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CompliancePage() {
  const [items, setItems] = useState([])
  const [dashboard, setDashboard] = useState({})
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [regFilter, setRegFilter] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [iRes, dRes] = await Promise.all([complianceAPI.list({ status: statusFilter || undefined }), complianceAPI.dashboard()])
      setItems(iRes.data.items || [])
      setDashboard(dRes.data || {})
    } catch { toast.error('Failed to load compliance data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [statusFilter])

  const pieData = [
    { name: 'Compliant', value: dashboard.by_status?.compliant || 15, color: '#10b981' },
    { name: 'Gaps', value: dashboard.by_status?.gap || 6, color: '#ef4444' },
    { name: 'Review', value: dashboard.by_status?.under_review || 3, color: '#f59e0b' },
  ]

  const barData = Object.entries(dashboard.by_regulation || {}).map(([name, count]) => ({
    name: name.length > 12 ? name.slice(0, 12) + '…' : name, count
  }))

  const filteredItems = items.filter(i => !regFilter || i.regulation?.toLowerCase().includes(regFilter.toLowerCase()))

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ShieldCheck size={20} className="text-emerald-400" /> Compliance Intelligence
          </h1>
          <p className="text-slate-400 text-xs mt-1">Factory Act · OISD · PESO · IS Standards — gap detection & audit packages</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => toast.success('Audit package generation queued (demo)')}
            className="btn-secondary flex items-center gap-2 text-sm">
            <Download size={14} /> Audit Package
          </button>
          <button onClick={() => setShowNew(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Add Requirement
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Compliance Rate', value: `${dashboard.compliance_rate ?? 62.5}%`, color: (dashboard.compliance_rate ?? 62.5) >= 80 ? 'text-emerald-400' : 'text-amber-400' },
          { label: 'Total Requirements', value: dashboard.total_requirements ?? 24, color: 'text-white' },
          { label: 'Active Gaps', value: dashboard.by_status?.gap ?? 6, color: 'text-red-400' },
          { label: 'Critical Gaps', value: dashboard.by_risk?.critical ?? 2, color: 'text-red-500' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-3">Status Distribution</h3>
          <div className="flex items-center gap-4">
            <ResponsiveContainer width={140} height={140}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={60} paddingAngle={3} dataKey="value">
                  {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {pieData.map(e => (
                <div key={e.name} className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: e.color }} />
                  <span className="text-slate-400">{e.name}</span>
                  <span className="text-white font-medium ml-auto">{e.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-3">By Regulation</h3>
          <ResponsiveContainer width="100%" height={130}>
            <BarChart data={barData} layout="vertical">
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} width={80} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9', fontSize: 12 }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filters + List */}
      <div className="flex gap-3">
        <input value={regFilter} onChange={e => setRegFilter(e.target.value)}
          placeholder="Filter by regulation..." className="input text-sm w-56" />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input text-sm w-40">
          <option value="">All statuses</option>
          <option value="compliant">Compliant</option>
          <option value="gap">Gaps only</option>
          <option value="under_review">Under Review</option>
        </select>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="card p-12 text-center"><RefreshCw size={24} className="animate-spin text-blue-400 mx-auto" /></div>
        ) : filteredItems.map(item => {
          const sc = STATUS_CONFIG[item.current_status] || STATUS_CONFIG.under_review
          const Icon = sc.icon
          return (
            <div key={item.id} className={clsx('card p-4 border-l-4', {
              'border-l-emerald-500': item.current_status === 'compliant',
              'border-l-red-500': item.current_status === 'gap',
              'border-l-amber-500': item.current_status === 'under_review',
            })}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="text-blue-400 text-xs font-semibold">{item.regulation}</span>
                    {item.clause && <span className="text-slate-500 text-xs">{item.clause}</span>}
                    <span className={`priority-${item.risk_level}`}>{item.risk_level}</span>
                    <span className={clsx('badge border', sc.bg, sc.color)}>
                      <Icon size={10} className="mr-1" />{sc.label}
                    </span>
                  </div>
                  <p className="text-slate-200 text-sm">{item.requirement}</p>
                  {item.gap_description && (
                    <p className="text-red-400 text-xs mt-1.5">⚠ {item.gap_description}</p>
                  )}
                  {item.corrective_action && (
                    <p className="text-slate-400 text-xs mt-1">→ {item.corrective_action}</p>
                  )}
                </div>
                <div className="text-right flex-shrink-0 text-xs text-slate-500 space-y-1">
                  {item.responsible_person && <div>{item.responsible_person}</div>}
                  {item.due_date && <div className={item.current_status === 'gap' ? 'text-red-400' : ''}>Due: {new Date(item.due_date).toLocaleDateString()}</div>}
                </div>
              </div>
            </div>
          )
        })}
        {!loading && filteredItems.length === 0 && (
          <div className="card p-12 text-center text-slate-500">
            No compliance items. <button onClick={() => setShowNew(true)} className="text-blue-400 hover:underline ml-1">Add your first requirement</button>
          </div>
        )}
      </div>

      {showNew && <NewItemModal onClose={() => setShowNew(false)} onSuccess={load} />}
    </div>
  )
}
