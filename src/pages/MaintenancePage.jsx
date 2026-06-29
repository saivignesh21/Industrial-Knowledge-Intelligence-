import { useState, useEffect } from 'react'
import { maintenanceAPI } from '../services/api'
import toast from 'react-hot-toast'
import { Wrench, Plus, AlertTriangle, CheckCircle2, Clock, TrendingDown, RefreshCw, X } from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from 'recharts'
import clsx from 'clsx'

const PRIORITY_COLOR = { critical: 'text-red-400', high: 'text-orange-400', medium: 'text-amber-400', low: 'text-slate-400' }
const HEALTH_COLOR = (s) => s >= 80 ? 'text-emerald-400' : s >= 60 ? 'text-amber-400' : s >= 40 ? 'text-orange-400' : 'text-red-400'
const HEALTH_BG = (s) => s >= 80 ? '#10b981' : s >= 60 ? '#f59e0b' : s >= 40 ? '#f97316' : '#ef4444'

function HealthGauge({ score }) {
  const data = [{ value: score, fill: HEALTH_BG(score) }]
  return (
    <div className="relative w-16 h-16">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" startAngle={90} endAngle={-270} data={data}>
          <RadialBar dataKey="value" cornerRadius={4} background={{ fill: '#1e293b' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={`text-xs font-bold ${HEALTH_COLOR(score)}`}>{score}</span>
      </div>
    </div>
  )
}

function NewRecordModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({
    equipment_id: '', equipment_name: '', plant_area: '',
    record_type: 'work_order', description: '', failure_mode: '',
    root_cause: '', corrective_action: '', status: 'open',
    priority: 'medium', health_score: 80,
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const save = async () => {
    if (!form.equipment_id || !form.description) return toast.error('Equipment ID and description are required')
    setSaving(true)
    try {
      await maintenanceAPI.create(form)
      toast.success('Work order created')
      onSuccess(); onClose()
    } catch { toast.error('Failed to create record') }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">New Maintenance Record</h2>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white"><X size={18} /></button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Equipment ID *</label>
            <input value={form.equipment_id} onChange={e => set('equipment_id', e.target.value.toUpperCase())}
              placeholder="P-101" className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Equipment Name</label>
            <input value={form.equipment_name} onChange={e => set('equipment_name', e.target.value)}
              placeholder="Feed Pump" className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Plant Area</label>
            <input value={form.plant_area} onChange={e => set('plant_area', e.target.value)}
              placeholder="Train A" className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Record Type</label>
            <select value={form.record_type} onChange={e => set('record_type', e.target.value)} className="input text-sm">
              <option value="work_order">Work Order</option>
              <option value="inspection">Inspection</option>
              <option value="failure">Failure Report</option>
              <option value="pm">Preventive Maintenance</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Priority</label>
            <select value={form.priority} onChange={e => set('priority', e.target.value)} className="input text-sm">
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Health Score (0-100)</label>
            <input type="number" min="0" max="100" value={form.health_score}
              onChange={e => set('health_score', parseInt(e.target.value) || 0)} className="input text-sm" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-slate-400 mb-1 block">Description *</label>
            <textarea value={form.description} onChange={e => set('description', e.target.value)}
              rows={2} placeholder="Describe the issue or maintenance task..." className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Failure Mode</label>
            <input value={form.failure_mode} onChange={e => set('failure_mode', e.target.value)}
              placeholder="e.g. Seal failure, Bearing wear" className="input text-sm" />
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Root Cause</label>
            <input value={form.root_cause} onChange={e => set('root_cause', e.target.value)}
              placeholder="e.g. Misalignment, overheating" className="input text-sm" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-slate-400 mb-1 block">Corrective Action</label>
            <textarea value={form.corrective_action} onChange={e => set('corrective_action', e.target.value)}
              rows={2} placeholder="Corrective/preventive actions taken or planned..." className="input text-sm" />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={save} disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {saving ? <RefreshCw size={16} className="animate-spin" /> : <Plus size={16} />} Create Record
          </button>
        </div>
      </div>
    </div>
  )
}

export default function MaintenancePage() {
  const [records, setRecords] = useState([])
  const [health, setHealth] = useState({})
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [tab, setTab] = useState('health')

  const load = async () => {
    setLoading(true)
    try {
      const [rRes, hRes, aRes] = await Promise.all([
        maintenanceAPI.list(),
        maintenanceAPI.health(),
        maintenanceAPI.alerts(),
      ])
      setRecords(rRes.data.records || [])
      setHealth(hRes.data || {})
      setAlerts(aRes.data.alerts || [])
    } catch { toast.error('Failed to load maintenance data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const equipmentList = health.equipment || []
  const summary = health.summary || {}

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Wrench size={20} className="text-amber-400" /> Maintenance Intelligence
          </h1>
          <p className="text-slate-400 text-xs mt-1">Predictive maintenance, RCA support, equipment health monitoring</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-secondary flex items-center gap-2 px-3"><RefreshCw size={14} /></button>
          <button onClick={() => setShowNew(true)} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> New Work Order
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total Equipment', value: summary.total_equipment ?? equipmentList.length ?? 6, icon: Wrench, color: 'text-blue-400' },
          { label: 'Critical Health', value: summary.critical_health ?? 1, icon: AlertTriangle, color: 'text-red-400' },
          { label: 'Warning Health', value: summary.warning_health ?? 2, icon: TrendingDown, color: 'text-amber-400' },
          { label: 'Good Health', value: summary.good_health ?? 3, icon: CheckCircle2, color: 'text-emerald-400' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <s.icon size={20} className={`${s.color} mx-auto mb-2`} />
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 gap-1">
        {[['health', 'Equipment Health'], ['alerts', `Predictive Alerts (${alerts.length})`], ['records', `Work Orders (${records.length})`]].map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)}
            className={clsx('px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px',
              tab === t ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200')}>
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card p-12 text-center"><RefreshCw size={24} className="animate-spin text-blue-400 mx-auto mb-3" /></div>
      ) : tab === 'health' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {equipmentList.map(eq => (
            <div key={eq.equipment_id} className="card p-4 flex items-start gap-4 hover:border-slate-700 transition-colors">
              <HealthGauge score={eq.health_score ?? 80} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-blue-400 text-sm font-medium">{eq.equipment_id}</span>
                  <span className="text-xs text-slate-500">{eq.plant_area}</span>
                </div>
                <p className="text-slate-300 text-sm truncate">{eq.equipment_name}</p>
                <div className="flex gap-3 mt-2 text-xs">
                  <span className={eq.open_work_orders > 0 ? 'text-amber-400' : 'text-slate-500'}>
                    {eq.open_work_orders} open WO
                  </span>
                  {eq.critical_issues > 0 && <span className="text-red-400">{eq.critical_issues} critical</span>}
                  {eq.next_maintenance && (
                    <span className="text-slate-500">Next: {new Date(eq.next_maintenance).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'alerts' ? (
        <div className="space-y-3">
          {alerts.map(a => (
            <div key={a.id} className={clsx('card p-4 border-l-4', {
              'border-l-red-500': a.priority === 'critical',
              'border-l-orange-500': a.priority === 'high',
              'border-l-amber-500': a.priority === 'medium',
              'border-l-slate-500': a.priority === 'low',
            })}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-blue-400 text-sm">{a.equipment_id}</span>
                    <span className="text-slate-400 text-xs">{a.equipment_name}</span>
                    <span className={`priority-${a.priority}`}>{a.priority}</span>
                  </div>
                  <p className="text-slate-200 text-sm">{a.alert_message}</p>
                  <p className="text-slate-400 text-xs mt-2">
                    <span className="text-emerald-400">→</span> {a.recommended_action}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className={`text-2xl font-bold ${HEALTH_COLOR(a.health_score ?? 80)}`}>{a.health_score ?? 80}</div>
                  <div className="text-xs text-slate-500">health</div>
                  {a.due_date && <div className="text-xs text-red-400 mt-1">Due: {new Date(a.due_date).toLocaleDateString()}</div>}
                </div>
              </div>
            </div>
          ))}
          {!alerts.length && <div className="card p-12 text-center text-slate-500">No predictive alerts at this time</div>}
        </div>
      ) : (
        <div className="card overflow-hidden">
          {records.length === 0 ? (
            <div className="p-12 text-center">
              <Wrench size={48} className="text-slate-700 mx-auto mb-4" />
              <p className="text-slate-400">No maintenance records yet</p>
              <button onClick={() => setShowNew(true)} className="btn-primary mt-4 inline-flex items-center gap-2">
                <Plus size={16} /> Create First Work Order
              </button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  {['Equipment', 'Type', 'Description', 'Priority', 'Status', 'Health', 'Created'].map(h => (
                    <th key={h} className="text-left text-xs text-slate-500 px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={r.id} className="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-mono text-blue-400 text-xs">{r.equipment_id}</div>
                      <div className="text-slate-400 text-xs truncate max-w-28">{r.equipment_name}</div>
                    </td>
                    <td className="px-4 py-3"><span className="badge bg-slate-800 text-slate-300 capitalize">{r.record_type?.replace('_', ' ')}</span></td>
                    <td className="px-4 py-3 text-slate-300 text-xs max-w-48 truncate">{r.description}</td>
                    <td className="px-4 py-3"><span className={`priority-${r.priority}`}>{r.priority}</span></td>
                    <td className="px-4 py-3"><span className={r.status === 'closed' ? 'status-indexed' : r.status === 'in_progress' ? 'status-processing' : 'badge bg-slate-700 text-slate-300 border border-slate-600'}>{r.status}</span></td>
                    <td className="px-4 py-3"><span className={`font-bold text-sm ${HEALTH_COLOR(r.health_score ?? 80)}`}>{r.health_score ?? '—'}</span></td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{r.created_at ? new Date(r.created_at).toLocaleDateString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {showNew && <NewRecordModal onClose={() => setShowNew(false)} onSuccess={load} />}
    </div>
  )
}
