import { useState, useEffect } from 'react'
import { dashboardAPI } from '../services/api'
import { Link } from 'react-router-dom'
import {
  FileText, MessageSquareText, Wrench, ShieldCheck,
  Network, TrendingUp, AlertTriangle, CheckCircle2,
  Clock, ArrowRight, Zap
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

const MOCK_TREND = [
  { day: 'Mon', queries: 42, docs: 3 },
  { day: 'Tue', queries: 67, docs: 8 },
  { day: 'Wed', queries: 55, docs: 5 },
  { day: 'Thu', queries: 89, docs: 12 },
  { day: 'Fri', queries: 78, docs: 7 },
  { day: 'Sat', queries: 34, docs: 2 },
  { day: 'Sun', queries: 61, docs: 9 },
]

function MetricCard({ icon: Icon, label, value, sub, color = 'blue', to }) {
  const colors = {
    blue: 'text-blue-400 bg-blue-900/30 border-blue-800/50',
    emerald: 'text-emerald-400 bg-emerald-900/30 border-emerald-800/50',
    amber: 'text-amber-400 bg-amber-900/30 border-amber-800/50',
    red: 'text-red-400 bg-red-900/30 border-red-800/50',
  }
  const card = (
    <div className={`card p-5 border ${colors[color].split(' ').slice(1).join(' ')} hover:border-opacity-80 transition-all`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-xs mb-2">{label}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
          {sub && <p className={`text-xs mt-1 ${colors[color].split(' ')[0]}`}>{sub}</p>}
        </div>
        <div className={`p-2.5 rounded-xl ${colors[color].split(' ').slice(1, 3).join(' ')} border ${colors[color].split(' ')[3]}`}>
          <Icon size={20} className={colors[color].split(' ')[0]} />
        </div>
      </div>
    </div>
  )
  return to ? <Link to={to}>{card}</Link> : card
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([dashboardAPI.overview(), dashboardAPI.activity()])
      .then(([ov, act]) => {
        setData(ov.data)
        setActivity(act.data.events || [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const d = data || {}
  const kb = d.knowledge_base || {}
  const maint = d.maintenance || {}
  const comp = d.compliance || {}
  const copilot = d.copilot || {}
  const kg = d.knowledge_graph || {}

  const pieData = [
    { name: 'Compliant', value: comp.compliant || 15, color: '#10b981' },
    { name: 'Gaps', value: comp.gaps || 6, color: '#ef4444' },
    { name: 'Review', value: (comp.total_requirements || 24) - (comp.compliant || 15) - (comp.gaps || 6), color: '#f59e0b' },
  ]

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Operations Overview</h1>
          <p className="text-slate-400 text-sm mt-1">Industrial Knowledge Intelligence — Real-time</p>
        </div>
        {d.is_demo && (
          <div className="flex items-center gap-2 bg-amber-900/30 border border-amber-700/50 text-amber-400 text-xs px-3 py-1.5 rounded-full">
            <Zap size={12} /> Demo Data — Upload documents to populate
          </div>
        )}
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={FileText} label="Documents Indexed" value={kb.indexed_documents ?? 119}
          sub={`${kb.total_chunks ?? 4823} chunks extracted`} color="blue" to="/documents" />
        <MetricCard icon={Network} label="Knowledge Graph Nodes" value={kg.total_nodes ?? 89}
          sub={`${kg.total_edges ?? 234} relationships`} color="emerald" to="/graph" />
        <MetricCard icon={Wrench} label="Open Work Orders" value={maint.open_work_orders ?? 14}
          sub={`${maint.critical_alerts ?? 3} critical`} color="amber" to="/maintenance" />
        <MetricCard icon={ShieldCheck} label="Compliance Rate" value={`${comp.compliance_rate ?? 62.5}%`}
          sub={`${comp.gaps ?? 6} gaps — ${comp.critical_gaps ?? 2} critical`} color={comp.compliance_rate >= 80 ? 'emerald' : 'red'} to="/compliance" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trend */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-white mb-4">7-Day Query & Ingestion Activity</h3>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={MOCK_TREND}>
              <defs>
                <linearGradient id="gQ" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }} />
              <Area type="monotone" dataKey="queries" stroke="#3b82f6" fill="url(#gQ)" name="Queries" strokeWidth={2} />
              <Area type="monotone" dataKey="docs" stroke="#10b981" fill="none" name="Documents" strokeWidth={2} strokeDasharray="4 2" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Compliance pie */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Compliance Status</h3>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#f1f5f9' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1 mt-2">
            {pieData.map(e => (
              <div key={e.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: e.color }} />
                  <span className="text-slate-400">{e.name}</span>
                </div>
                <span className="text-white font-medium">{e.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Copilot stats */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-white">AI Copilot Performance</h3>
            <Link to="/copilot" className="text-blue-400 text-xs flex items-center gap-1 hover:text-blue-300">
              Open <ArrowRight size={12} />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total Queries', value: copilot.total_queries ?? 1247 },
              { label: 'Avg Confidence', value: `${Math.round((copilot.avg_confidence ?? 0.81) * 100)}%` },
              { label: 'Avg Response', value: `${((copilot.avg_response_time_ms ?? 1340) / 1000).toFixed(1)}s` },
            ].map(s => (
              <div key={s.label} className="bg-slate-800/50 rounded-lg p-3 text-center">
                <div className="text-xl font-bold text-blue-400">{s.value}</div>
                <div className="text-xs text-slate-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
          {d.recent_queries?.length > 0 && (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-slate-500">Recent queries</p>
              {d.recent_queries.slice(0, 3).map((q, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  <MessageSquareText size={12} className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <span className="text-slate-400 truncate">{q.question}</span>
                  <span className="text-emerald-400 flex-shrink-0">{Math.round(q.confidence * 100)}%</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity feed */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Live Activity Feed</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {activity.slice(0, 8).map((ev, i) => (
              <div key={i} className="flex items-start gap-3 text-xs">
                <span className="text-base leading-none mt-0.5">{ev.icon}</span>
                <div className="min-w-0">
                  <p className="text-slate-300 truncate">{ev.message}</p>
                  <p className="text-slate-600 mt-0.5">{ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ''}</p>
                </div>
                {ev.priority === 'critical' && <span className="priority-critical flex-shrink-0">Critical</span>}
                {ev.status === 'indexed' && <span className="status-indexed flex-shrink-0">Indexed</span>}
              </div>
            ))}
            {!activity.length && (
              <p className="text-slate-500 text-sm text-center py-4">No activity yet — upload a document to start</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
