import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookX, Check, Trash2, Loader2, Filter, BarChart3 } from 'lucide-react'
import api from '../lib/api'
import clsx from 'clsx'

export default function MistakeVaultPage() {
  const [mistakes, setMistakes] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all | pending | mastered
  const [expandedId, setExpandedId] = useState(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [mistakesRes, statsRes] = await Promise.all([
        api.get('/mistakes'),
        api.get('/mistakes/stats')
      ])
      setMistakes(mistakesRes.data)
      setStats(statsRes.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const markMastered = async (id) => {
    try {
      await api.post(`/mistakes/${id}/master`)
      setMistakes(prev => prev.map(m => m._id === id ? { ...m, mastered: true } : m))
    } catch (err) {
      console.error(err)
    }
  }

  const deleteMistake = async (id) => {
    try {
      await api.delete(`/mistakes/${id}`)
      setMistakes(prev => prev.filter(m => m._id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  const filtered = mistakes.filter(m => {
    if (filter === 'pending') return !m.mastered
    if (filter === 'mastered') return m.mastered
    return true
  })

  if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-primary-400 w-8 h-8" /></div>

  return (
    <div className="max-w-4xl mx-auto py-8 px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <BookX className="text-red-400" /> Mistake Vault
          </h1>
          <p className="text-slate-400 mt-1">Track and master your weak spots</p>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-dark-800 border border-dark-600 rounded-xl p-5 text-center">
            <div className="text-3xl font-bold text-red-400">{stats.total}</div>
            <div className="text-slate-500 text-sm mt-1">Total Mistakes</div>
          </div>
          <div className="bg-dark-800 border border-dark-600 rounded-xl p-5 text-center">
            <div className="text-3xl font-bold text-green-400">{stats.mastered}</div>
            <div className="text-slate-500 text-sm mt-1">Mastered</div>
          </div>
          <div className="bg-dark-800 border border-dark-600 rounded-xl p-5 text-center">
            <div className="text-3xl font-bold text-orange-400">{stats.pending}</div>
            <div className="text-slate-500 text-sm mt-1">Pending Review</div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {['all', 'pending', 'mastered'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={clsx(
              "px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-colors",
              filter === f ? "bg-primary-600 text-white" : "bg-dark-800 text-slate-400 hover:text-white"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Mistakes List */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-dark-800 border border-dark-600 rounded-2xl">
          <BookX className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 font-medium">
            {filter === 'all' ? 'No mistakes yet! Keep quizzing to track your weak spots.' : `No ${filter} mistakes.`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {filtered.map((m, i) => (
              <motion.div
                key={m._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ delay: i * 0.03 }}
                className={clsx(
                  "bg-dark-800 border rounded-2xl overflow-hidden",
                  m.mastered ? "border-green-500/30" : "border-dark-600"
                )}
              >
                {/* Question Header */}
                <button
                  onClick={() => setExpandedId(expandedId === m._id ? null : m._id)}
                  className="w-full text-left p-5 flex items-start justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-white text-sm leading-relaxed">{m.question.question}</h3>
                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                      <span className="text-xs bg-dark-700 text-slate-400 px-2 py-0.5 rounded">{m.question.subject}</span>
                      {m.question.topic && <span className="text-xs bg-dark-700 text-slate-400 px-2 py-0.5 rounded">{m.question.topic}</span>}
                      <span className="text-xs text-red-400">Wrong {m.wrong_count}x</span>
                      {m.mastered && <span className="text-xs text-green-400 font-bold">✓ Mastered</span>}
                    </div>
                  </div>
                  <span className="text-slate-600 text-sm shrink-0">{expandedId === m._id ? '▲' : '▼'}</span>
                </button>

                {/* Expanded Detail */}
                <AnimatePresence>
                  {expandedId === m._id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 space-y-4 border-t border-dark-600 pt-4">
                        {/* Options with correct highlighted */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {m.question.options.map((opt, idx) => (
                            <div
                              key={idx}
                              className={clsx(
                                "px-4 py-2.5 rounded-xl text-sm border",
                                idx === m.question.correct_idx
                                  ? "bg-green-900/30 border-green-500/50 text-green-300"
                                  : "bg-dark-900 border-dark-600 text-slate-500"
                              )}
                            >
                              {opt}
                            </div>
                          ))}
                        </div>

                        {/* Explanation */}
                        {m.question.explanation && (
                          <div className="bg-dark-900 border border-dark-600 rounded-xl p-4">
                            <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Explanation</span>
                            <p className="text-slate-300 text-sm mt-1">{m.question.explanation}</p>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex gap-3">
                          {!m.mastered && (
                            <button
                              onClick={() => markMastered(m._id)}
                              className="flex items-center gap-2 px-4 py-2 bg-green-900/20 text-green-400 border border-green-500/30 rounded-xl text-sm font-semibold hover:bg-green-900/40 transition-colors"
                            >
                              <Check size={14} /> Mark Mastered
                            </button>
                          )}
                          <button
                            onClick={() => deleteMistake(m._id)}
                            className="flex items-center gap-2 px-4 py-2 bg-red-900/10 text-red-400 border border-red-900/30 rounded-xl text-sm font-semibold hover:bg-red-900/30 transition-colors"
                          >
                            <Trash2 size={14} /> Remove
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
