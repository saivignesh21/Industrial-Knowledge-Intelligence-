import { useState, useEffect, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { documentsAPI } from '../services/api'
import toast from 'react-hot-toast'
import { Upload, FileText, Trash2, RefreshCw, Search, Filter, CheckCircle2, Clock, AlertCircle, ChevronDown } from 'lucide-react'
import clsx from 'clsx'

const CATEGORIES = ['maintenance', 'safety', 'engineering', 'compliance', 'operations', 'quality', 'project', 'incident', 'other']
const FILE_ICONS = { pdf: '📄', docx: '📝', doc: '📝', xlsx: '📊', xls: '📊', csv: '📊', txt: '📃', png: '🖼️', jpg: '🖼️' }

function UploadModal({ onClose, onSuccess }) {
  const [file, setFile] = useState(null)
  const [category, setCategory] = useState('maintenance')
  const [plantArea, setPlantArea] = useState('')
  const [equipTag, setEquipTag] = useState('')
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)

  const onDrop = useCallback(files => setFile(files[0]), [])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: false, maxSize: 50 * 1024 * 1024 })

  const handleUpload = async () => {
    if (!file) return toast.error('Select a file first')
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('category', category)
      fd.append('plant_area', plantArea)
      fd.append('equipment_tag', equipTag)
      await documentsAPI.upload(fd, setProgress)
      toast.success(`"${file.name}" uploaded and queued for processing`)
      onSuccess()
      onClose()
    } catch (err) {
      toast.error(err?.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card w-full max-w-lg p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Upload Document</h2>

        {/* Drop zone */}
        <div {...getRootProps()} className={clsx(
          'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
          isDragActive ? 'border-blue-500 bg-blue-900/20' : 'border-slate-700 hover:border-slate-500',
          file ? 'bg-emerald-900/10 border-emerald-700' : ''
        )}>
          <input {...getInputProps()} />
          {file ? (
            <div>
              <div className="text-3xl mb-2">{FILE_ICONS[file.name.split('.').pop()] || '📄'}</div>
              <p className="text-emerald-400 font-medium">{file.name}</p>
              <p className="text-slate-500 text-xs mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
            </div>
          ) : (
            <div>
              <Upload size={32} className="text-slate-500 mx-auto mb-3" />
              <p className="text-slate-300 text-sm">Drop a file here or <span className="text-blue-400">browse</span></p>
              <p className="text-slate-500 text-xs mt-1">PDF, DOCX, XLSX, TXT, CSV, Images — max 50MB</p>
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="input text-sm capitalize">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400 mb-1 block">Plant Area</label>
            <input value={plantArea} onChange={e => setPlantArea(e.target.value)}
              placeholder="e.g. Train A, Utility" className="input text-sm" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-slate-400 mb-1 block">Equipment Tag (optional)</label>
            <input value={equipTag} onChange={e => setEquipTag(e.target.value.toUpperCase())}
              placeholder="e.g. P-101, HX-201" className="input text-sm" />
          </div>
        </div>

        {uploading && (
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Uploading...</span><span>{progress}%</span>
            </div>
            <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleUpload} disabled={!file || uploading} className="btn-primary flex-1 flex items-center justify-center gap-2">
            {uploading ? <RefreshCw size={16} className="animate-spin" /> : <Upload size={16} />}
            {uploading ? 'Uploading...' : 'Upload & Process'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState([])
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)
  const [showUpload, setShowUpload] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [docsRes, statsRes] = await Promise.all([
        documentsAPI.list({ category: catFilter || undefined, status: statusFilter || undefined }),
        documentsAPI.stats()
      ])
      setDocs(docsRes.data.documents || [])
      setStats(statsRes.data || {})
    } catch { toast.error('Failed to load documents') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [catFilter, statusFilter])

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"?`)) return
    try {
      await documentsAPI.delete(id)
      toast.success('Document deleted')
      load()
    } catch { toast.error('Delete failed') }
  }

  const filtered = docs.filter(d =>
    !search || d.filename?.toLowerCase().includes(search.toLowerCase()) || d.equipment_tag?.toLowerCase().includes(search.toLowerCase())
  )

  const statusBadge = (s) => {
    if (s === 'indexed') return <span className="status-indexed flex items-center gap-1"><CheckCircle2 size={10} />Indexed</span>
    if (s === 'processing') return <span className="status-processing flex items-center gap-1"><Clock size={10} />Processing</span>
    return <span className="status-failed flex items-center gap-1"><AlertCircle size={10} />Failed</span>
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Document Library</h1>
          <p className="text-slate-400 text-xs mt-1">Universal ingestion — PDFs, drawings, manuals, reports, spreadsheets</p>
        </div>
        <button onClick={() => setShowUpload(true)} className="btn-primary flex items-center gap-2">
          <Upload size={16} /> Upload Document
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total', value: stats.total_documents ?? 0, color: 'text-white' },
          { label: 'Indexed', value: stats.by_status?.indexed ?? 0, color: 'text-emerald-400' },
          { label: 'Processing', value: stats.by_status?.processing ?? 0, color: 'text-amber-400' },
          { label: 'Chunks', value: stats.total_chunks ?? 0, color: 'text-blue-400' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-slate-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by filename or equipment tag..." className="input pl-9 text-sm" />
        </div>
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="input w-40 text-sm">
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input w-36 text-sm">
          <option value="">All statuses</option>
          <option value="indexed">Indexed</option>
          <option value="processing">Processing</option>
          <option value="failed">Failed</option>
        </select>
        <button onClick={load} className="btn-secondary flex items-center gap-2 px-3">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div className="card p-12 text-center">
          <RefreshCw size={24} className="animate-spin text-blue-400 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">Loading documents...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <FileText size={48} className="text-slate-700 mx-auto mb-4" />
          <p className="text-slate-300 font-medium">No documents yet</p>
          <p className="text-slate-500 text-sm mt-2">Upload your first document to start building the knowledge base</p>
          <button onClick={() => setShowUpload(true)} className="btn-primary mt-6 inline-flex items-center gap-2">
            <Upload size={16} /> Upload Document
          </button>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  {['Document', 'Category', 'Equipment', 'Area', 'Chunks', 'Entities', 'Status', 'Uploaded', ''].map(h => (
                    <th key={h} className="text-left text-xs text-slate-500 font-medium px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc, i) => (
                  <tr key={doc.id} className={clsx('border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors', i % 2 === 0 ? '' : 'bg-slate-900/30')}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span>{FILE_ICONS[doc.file_type] || '📄'}</span>
                        <div>
                          <p className="text-slate-200 font-medium truncate max-w-48" title={doc.filename}>{doc.filename}</p>
                          <p className="text-slate-500 text-xs">{doc.file_type?.toUpperCase()} · {doc.file_size ? `${(doc.file_size / 1024).toFixed(0)}KB` : ''}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="badge bg-slate-800 text-slate-300 capitalize">{doc.category}</span></td>
                    <td className="px-4 py-3 text-blue-400 font-mono text-xs">{doc.equipment_tag || '—'}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{doc.plant_area || '—'}</td>
                    <td className="px-4 py-3 text-slate-300">{doc.chunk_count ?? 0}</td>
                    <td className="px-4 py-3 text-slate-300">{doc.entities_extracted ?? 0}</td>
                    <td className="px-4 py-3">{statusBadge(doc.status)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDelete(doc.id, doc.filename)}
                        className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} onSuccess={load} />}
    </div>
  )
}
