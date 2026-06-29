import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../store/auth'
import {
  LayoutDashboard, MessageSquareText, FileText, Wrench,
  ShieldCheck, Network, LogOut, ChevronLeft, ChevronRight,
  Zap, Bell, User, Menu
} from 'lucide-react'
import clsx from 'clsx'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/copilot', icon: MessageSquareText, label: 'AI Copilot' },
  { to: '/documents', icon: FileText, label: 'Documents' },
  { to: '/maintenance', icon: Wrench, label: 'Maintenance' },
  { to: '/compliance', icon: ShieldCheck, label: 'Compliance' },
  { to: '/graph', icon: Network, label: 'Knowledge Graph' },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      {/* Sidebar */}
      <aside className={clsx(
        'flex flex-col bg-slate-900 border-r border-slate-800 transition-all duration-300 flex-shrink-0',
        collapsed ? 'w-16' : 'w-60'
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Zap size={16} className="text-white" />
          </div>
          {!collapsed && (
            <div>
              <div className="font-bold text-white text-sm leading-tight">IntelliPlant</div>
              <div className="text-blue-400 text-xs">AI Platform</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {NAV.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors group',
                isActive
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              )}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User + collapse */}
        <div className="border-t border-slate-800 p-2 space-y-1">
          {!collapsed && (
            <div className="px-3 py-2 flex items-center gap-2">
              <div className="w-7 h-7 bg-blue-700 rounded-full flex items-center justify-center">
                <User size={14} className="text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-white truncate">{user?.full_name || user?.username}</div>
                <div className="text-xs text-slate-500 truncate capitalize">{user?.role}</div>
              </div>
            </div>
          )}
          <button
            onClick={() => { logout(); navigate('/login') }}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-400 hover:bg-red-900/20 w-full transition-colors"
          >
            <LogOut size={16} className="flex-shrink-0" />
            {!collapsed && 'Logout'}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-500 hover:text-slate-300 hover:bg-slate-800 w-full transition-colors"
          >
            {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Collapse</span></>}
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between px-6 flex-shrink-0">
          <div className="text-slate-400 text-sm">
            Industrial Knowledge Intelligence Platform
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-emerald-900/30 border border-emerald-800/50 text-emerald-400 text-xs px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              System Online
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
