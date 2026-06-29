import { useState, useEffect, useRef, useCallback } from 'react'
import { graphAPI } from '../services/api'
import { Network, RefreshCw, Info, Search, ZoomIn, ZoomOut } from 'lucide-react'
import toast from 'react-hot-toast'

const NODE_COLORS = {
  equipment: '#3b82f6',
  document: '#10b981',
  regulation: '#f59e0b',
  parameter: '#8b5cf6',
  location: '#ef4444',
  person: '#06b6d4',
  unknown: '#6b7280',
}

const NODE_LABELS = {
  equipment: 'Equipment',
  document: 'Document',
  regulation: 'Regulation',
  parameter: 'Parameter',
  location: 'Location',
  person: 'Person',
}

// Simple canvas-based graph renderer
function GraphCanvas({ nodes, edges, onNodeClick }) {
  const canvasRef = useRef(null)
  const [positions, setPositions] = useState({})
  const [dragging, setDragging] = useState(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [scale, setScale] = useState(1)
  const [hoveredNode, setHoveredNode] = useState(null)
  const animRef = useRef(null)
  const posRef = useRef({})

  // Force-directed layout initialization
  useEffect(() => {
    if (!nodes.length) return
    const cx = 400, cy = 300
    const init = {}
    nodes.forEach((n, i) => {
      const angle = (i / nodes.length) * Math.PI * 2
      const r = 100 + Math.random() * 150
      init[n.id] = {
        x: cx + Math.cos(angle) * r + (Math.random() - 0.5) * 50,
        y: cy + Math.sin(angle) * r + (Math.random() - 0.5) * 50,
        vx: 0, vy: 0
      }
    })
    posRef.current = init
    setPositions({ ...init })
    runSimulation()
  }, [nodes])

  const runSimulation = useCallback(() => {
    let iter = 0
    const tick = () => {
      if (iter++ > 200) return
      const pos = posRef.current
      const nodeArr = Object.keys(pos)

      // Repulsion
      nodeArr.forEach(a => {
        nodeArr.forEach(b => {
          if (a === b) return
          const dx = pos[a].x - pos[b].x
          const dy = pos[a].y - pos[b].y
          const dist = Math.sqrt(dx * dx + dy * dy) || 1
          const force = 3000 / (dist * dist)
          pos[a].vx += (dx / dist) * force
          pos[a].vy += (dy / dist) * force
        })
      })

      // Attraction along edges
      edges.forEach(e => {
        const a = pos[e.source], b = pos[e.target]
        if (!a || !b) return
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy) || 1
        const force = (dist - 120) * 0.05
        a.vx += (dx / dist) * force
        a.vy += (dy / dist) * force
        b.vx -= (dx / dist) * force
        b.vy -= (dy / dist) * force
      })

      // Center gravity
      nodeArr.forEach(id => {
        pos[id].vx += (400 - pos[id].x) * 0.005
        pos[id].vy += (300 - pos[id].y) * 0.005
      })

      // Apply velocity with damping
      nodeArr.forEach(id => {
        pos[id].vx *= 0.85
        pos[id].vy *= 0.85
        pos[id].x += pos[id].vx
        pos[id].y += pos[id].vy
      })

      setPositions({ ...pos })
      animRef.current = requestAnimationFrame(tick)
    }
    if (animRef.current) cancelAnimationFrame(animRef.current)
    animRef.current = requestAnimationFrame(tick)
  }, [edges])

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !Object.keys(positions).length) return
    const ctx = canvas.getContext('2d')
    const W = canvas.width, H = canvas.height
    ctx.clearRect(0, 0, W, H)
    ctx.save()
    ctx.translate(offset.x, offset.y)
    ctx.scale(scale, scale)

    // Edges
    edges.forEach(e => {
      const a = positions[e.source], b = positions[e.target]
      if (!a || !b) return
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 1
      ctx.stroke()
    })

    // Nodes
    nodes.forEach(n => {
      const p = positions[n.id]
      if (!p) return
      const r = n.size || 12
      const isHovered = hoveredNode === n.id
      ctx.beginPath()
      ctx.arc(p.x, p.y, isHovered ? r + 3 : r, 0, Math.PI * 2)
      ctx.fillStyle = n.color || '#6b7280'
      ctx.fill()
      if (isHovered) {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      ctx.fillStyle = '#e2e8f0'
      ctx.font = `${isHovered ? 'bold ' : ''}11px system-ui`
      ctx.textAlign = 'center'
      ctx.fillText(n.label || n.id, p.x, p.y + r + 14)
    })

    ctx.restore()
  }, [positions, nodes, edges, offset, scale, hoveredNode])

  const getNodeAt = useCallback((cx, cy) => {
    const px = (cx - offset.x) / scale
    const py = (cy - offset.y) / scale
    for (const n of nodes) {
      const p = positions[n.id]
      if (!p) continue
      const r = (n.size || 12) + 4
      if ((px - p.x) ** 2 + (py - p.y) ** 2 <= r * r) return n
    }
    return null
  }, [nodes, positions, offset, scale])

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const node = getNodeAt(e.clientX - rect.left, e.clientY - rect.top)
    setHoveredNode(node?.id || null)
    if (dragging) {
      setOffset(o => ({ x: o.x + e.movementX, y: o.y + e.movementY }))
    }
  }

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const node = getNodeAt(e.clientX - rect.left, e.clientY - rect.top)
    if (node) onNodeClick?.(node)
  }

  return (
    <canvas
      ref={canvasRef}
      width={800} height={560}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      onMouseMove={handleMouseMove}
      onMouseDown={() => setDragging(true)}
      onMouseUp={() => setDragging(false)}
      onMouseLeave={() => { setDragging(false); setHoveredNode(null) }}
      onClick={handleClick}
      onWheel={e => setScale(s => Math.max(0.3, Math.min(3, s - e.deltaY * 0.001)))}
    />
  )
}

export default function KnowledgeGraphPage() {
  const [graphData, setGraphData] = useState({ nodes: [], edges: [], stats: {} })
  const [loading, setLoading] = useState(true)
  const [selectedNode, setSelectedNode] = useState(null)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await graphAPI.visualization()
      setGraphData(data)
    } catch { toast.error('Failed to load graph') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filteredNodes = search
    ? graphData.nodes.filter(n => n.label?.toLowerCase().includes(search.toLowerCase()))
    : graphData.nodes

  const stats = graphData.stats || {}

  return (
    <div className="space-y-4 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Network size={20} className="text-purple-400" /> Knowledge Graph
          </h1>
          <p className="text-slate-400 text-xs mt-1">Equipment · Documents · Regulations · Parameters — interconnected</p>
        </div>
        <div className="flex items-center gap-3">
          {graphData.is_demo && (
            <span className="text-amber-400 text-xs bg-amber-900/30 border border-amber-700/50 px-3 py-1.5 rounded-full">
              Demo graph — upload documents to build your plant's knowledge graph
            </span>
          )}
          <button onClick={load} className="btn-secondary flex items-center gap-2 px-3">
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-3 flex-shrink-0">
        {[
          { label: 'Total Nodes', value: stats.total_nodes ?? graphData.nodes.length, color: 'text-white' },
          { label: 'Edges', value: stats.total_edges ?? graphData.edges.length, color: 'text-slate-300' },
          { label: 'Equipment', value: stats.equipment_count ?? graphData.nodes.filter(n => n.type === 'equipment').length, color: 'text-blue-400' },
          { label: 'Documents', value: stats.document_count ?? graphData.nodes.filter(n => n.type === 'document').length, color: 'text-emerald-400' },
          { label: 'Regulations', value: stats.regulation_count ?? graphData.nodes.filter(n => n.type === 'regulation').length, color: 'text-amber-400' },
        ].map(s => (
          <div key={s.label} className="card p-3 text-center">
            <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Main area */}
      <div className="flex gap-4 flex-1 min-h-0">
        {/* Graph */}
        <div className="card flex-1 relative overflow-hidden">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <RefreshCw size={32} className="animate-spin text-blue-400" />
            </div>
          ) : (
            <GraphCanvas
              nodes={filteredNodes}
              edges={graphData.edges}
              onNodeClick={setSelectedNode}
            />
          )}
          {/* Controls hint */}
          <div className="absolute bottom-3 left-3 text-xs text-slate-600">
            Drag to pan · Scroll to zoom · Click node to inspect
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-64 flex flex-col gap-3 flex-shrink-0">
          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search nodes..." className="input pl-9 text-sm" />
          </div>

          {/* Legend */}
          <div className="card p-4">
            <h3 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wide">Node Types</h3>
            <div className="space-y-2">
              {Object.entries(NODE_LABELS).map(([type, label]) => (
                <div key={type} className="flex items-center gap-2 text-sm">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: NODE_COLORS[type] }} />
                  <span className="text-slate-400">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Selected node */}
          {selectedNode && (
            <div className="card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Node Detail</h3>
                <button onClick={() => setSelectedNode(null)} className="text-slate-600 hover:text-slate-300">
                  <Info size={14} />
                </button>
              </div>
              <div className="space-y-2">
                <div>
                  <div className="text-xs text-slate-500">Label</div>
                  <div className="text-sm text-white font-medium">{selectedNode.label}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Type</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: NODE_COLORS[selectedNode.type] }} />
                    <span className="text-sm text-slate-300 capitalize">{selectedNode.type}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Connected edges</div>
                  <div className="text-sm text-white">
                    {graphData.edges.filter(e => e.source === selectedNode.id || e.target === selectedNode.id).length}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Node list */}
          <div className="card p-3 flex-1 overflow-y-auto">
            <h3 className="text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">All Nodes</h3>
            <div className="space-y-1">
              {filteredNodes.slice(0, 40).map(n => (
                <button key={n.id} onClick={() => setSelectedNode(n)}
                  className="flex items-center gap-2 w-full text-left p-1.5 rounded hover:bg-slate-800 transition-colors">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: NODE_COLORS[n.type] || '#6b7280' }} />
                  <span className="text-xs text-slate-300 truncate">{n.label}</span>
                </button>
              ))}
              {filteredNodes.length > 40 && (
                <p className="text-xs text-slate-600 text-center pt-1">+{filteredNodes.length - 40} more</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
