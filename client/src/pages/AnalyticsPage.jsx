import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart3, TrendingUp, Zap, Flame, Trophy, Brain,
  BookX, Target, Clock, Loader2, Activity
} from 'lucide-react'
import api from '../lib/api'
import clsx from 'clsx'

const SUBJECT_COLORS = {
  'Computer Science': '#6366f1',
  'Data Structures': '#8b5cf6',
  'Operating Systems': '#ec4899',
  'Databases': '#f59e0b',
  'Computer Networks': '#10b981',
  'OOPs': '#06b6d4',
}

function StatCard({ icon: Icon, label, value, sub, color = 'primary', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: delay * 0.1, duration: 0.4 }}
      className="bg-dark-800 border border-dark-600 rounded-2xl p-5 flex flex-col gap-1"
    >
      <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <div className={clsx("text-3xl font-black", {
        'text-primary-400': color === 'primary',
        'text-green-400': color === 'green',
        'text-orange-400': color === 'orange',
        'text-red-400': color === 'red',
        'text-accent-400': color === 'accent',
      })}>
        {value}
      </div>
      {sub && <div className="text-xs text-slate-500">{sub}</div>}
    </motion.div>
  )
}

function BarChartSimple({ data, maxVal }) {
  if (!data || data.length === 0) return null
  const max = maxVal || Math.max(...data.map(d => d.questionsAnswered), 1)

  return (
    <div className="flex items-end gap-2 h-40">
      {data.map((d, i) => (
        <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
          <span className="text-[10px] text-slate-500 font-semibold">
            {d.questionsAnswered > 0 ? d.questionsAnswered : ''}
          </span>
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: `${Math.max((d.questionsAnswered / max) * 100, 4)}%` }}
            transition={{ delay: i * 0.08, duration: 0.5, ease: 'easeOut' }}
            className={clsx(
              "w-full rounded-t-lg min-h-[4px]",
              d.questionsAnswered > 0
                ? "bg-gradient-to-t from-primary-600 to-primary-400"
                : "bg-dark-700"
            )}
          />
          <span className="text-[10px] text-slate-600 font-medium">{d.day}</span>
        </div>
      ))}
    </div>
  )
}

function SubjectBar({ subject, accuracy, totalAnswered, delay }) {
  const color = SUBJECT_COLORS[subject] || '#6366f1'
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: delay * 0.08 }}
      className="space-y-1.5"
    >
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-300 font-medium">{subject}</span>
        <div className="flex items-center gap-3">
          <span className="text-slate-500 text-xs">{totalAnswered} Qs</span>
          <span className="font-bold text-white">{accuracy}%</span>
        </div>
      </div>
      <div className="h-2.5 bg-dark-700 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${accuracy}%` }}
          transition={{ delay: delay * 0.08 + 0.2, duration: 0.8, ease: 'easeOut' }}
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </motion.div>
  )
}

function formatMs(ms) {
  if (!ms || ms <= 0) return '0m'
  const mins = Math.floor(ms / 60000)
  const hrs = Math.floor(mins / 60)
  if (hrs > 0) return `${hrs}h ${mins % 60}m`
  return `${mins}m`
}

export default function AnalyticsPage() {
  const [overview, setOverview] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [weekly, setWeekly] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAnalytics()
  }, [])

  const fetchAnalytics = async () => {
    try {
      const [overviewRes, subjectsRes, weeklyRes] = await Promise.all([
        api.get('/analytics/overview'),
        api.get('/analytics/subject-breakdown'),
        api.get('/analytics/weekly-activity')
      ])
      setOverview(overviewRes.data)
      setSubjects(subjectsRes.data)
      setWeekly(weeklyRes.data)
    } catch (err) {
      console.error('Failed to load analytics:', err)
      setError('Failed to load analytics data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="animate-spin text-primary-400 w-8 h-8" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center space-y-3">
          <BarChart3 className="w-12 h-12 text-slate-600 mx-auto" />
          <p className="text-slate-400">{error}</p>
          <button onClick={fetchAnalytics} className="text-primary-400 hover:underline text-sm">
            Retry
          </button>
        </div>
      </div>
    )
  }

  const totalQuestions = weekly.reduce((sum, d) => sum + d.questionsAnswered, 0)

  return (
    <div className="max-w-5xl mx-auto py-8 px-6 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <BarChart3 className="text-primary-400" /> Analytics
        </h1>
        <p className="text-slate-400 mt-1">Track your learning progress and identify weak spots</p>
      </motion.div>

      {/* Overview Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard icon={Zap} label="Total XP" value={overview?.xp ?? 0} sub={`Level ${overview?.level ?? 1}`} color="primary" delay={0} />
        <StatCard icon={Flame} label="Streak" value={`${overview?.streak ?? 0}d`} sub="Current streak" color="orange" delay={1} />
        <StatCard icon={Target} label="Quizzes" value={overview?.quizzes?.completed ?? 0} sub={`Avg ${overview?.quizzes?.avgScore ?? 0}%`} color="green" delay={2} />
        <StatCard icon={Trophy} label="Boss Wins" value={overview?.bossBattles?.wins ?? 0} sub={`${overview?.bossBattles?.total ?? 0} total battles`} color="accent" delay={3} />
        <StatCard icon={BookX} label="Weak Spots" value={overview?.mistakes?.pending ?? 0} sub={`${overview?.mistakes?.mastered ?? 0} mastered`} color="red" delay={4} />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-800 border border-dark-600 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary-400" />
              Weekly Activity
            </h2>
            <span className="text-xs text-slate-500 bg-dark-700 px-2.5 py-1 rounded-full">
              {totalQuestions} questions this week
            </span>
          </div>

          {totalQuestions === 0 ? (
            <div className="h-40 flex items-center justify-center">
              <p className="text-slate-600 text-sm">No activity this week. Start a quiz to see data!</p>
            </div>
          ) : (
            <BarChartSimple data={weekly} />
          )}
        </motion.div>

        {/* Subject Accuracy Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-dark-800 border border-dark-600 rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Brain className="w-4 h-4 text-accent-400" />
              Subject Accuracy
            </h2>
          </div>

          {subjects.length === 0 ? (
            <div className="h-40 flex items-center justify-center">
              <p className="text-slate-600 text-sm">Complete quizzes to see subject breakdown</p>
            </div>
          ) : (
            <div className="space-y-4">
              {subjects.map((s, i) => (
                <SubjectBar
                  key={s.subject}
                  subject={s.subject}
                  accuracy={s.accuracy}
                  totalAnswered={s.totalAnswered}
                  delay={i}
                />
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Study Time & Recent XP */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-dark-800 border border-dark-600 rounded-2xl p-6"
      >
        <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-green-400" />
          Study Summary
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-dark-900 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-white">{formatMs(overview?.totalStudyTimeMs)}</div>
            <div className="text-xs text-slate-500 mt-1">Total Quiz Time</div>
          </div>
          <div className="bg-dark-900 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-white">{overview?.quizzes?.completed ?? 0}</div>
            <div className="text-xs text-slate-500 mt-1">Quizzes Completed</div>
          </div>
          <div className="bg-dark-900 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-white">{overview?.bossBattles?.wins ?? 0}/{overview?.bossBattles?.total ?? 0}</div>
            <div className="text-xs text-slate-500 mt-1">Boss Win Rate</div>
          </div>
          <div className="bg-dark-900 rounded-xl p-4 text-center">
            <div className="text-2xl font-black text-white">{overview?.mistakes?.mastered ?? 0}</div>
            <div className="text-xs text-slate-500 mt-1">Mistakes Mastered</div>
          </div>
        </div>
      </motion.div>

      {/* Recent XP Log */}
      {overview?.recentXP?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-dark-800 border border-dark-600 rounded-2xl p-6"
        >
          <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary-400" />
            Recent XP Activity
          </h2>
          <div className="space-y-2">
            {overview.recentXP.map((log, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-dark-700 last:border-0">
                <div className="flex items-center gap-3">
                  <div className={clsx(
                    "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold",
                    log.source === 'quiz' && "bg-primary-600/20 text-primary-400",
                    log.source === 'boss' && "bg-red-600/20 text-red-400",
                    log.source === 'interview' && "bg-accent-600/20 text-accent-400",
                  )}>
                    {log.source === 'quiz' ? '📝' : log.source === 'boss' ? '⚔️' : '🎤'}
                  </div>
                  <div>
                    <span className="text-sm text-slate-300 font-medium capitalize">{log.source}</span>
                    <span className="text-xs text-slate-600 ml-2">
                      {new Date(log.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                </div>
                <span className="text-sm font-bold text-green-400">+{log.amount} XP</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  )
}
