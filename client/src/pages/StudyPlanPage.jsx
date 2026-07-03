import { useState, useEffect } from 'react'
import { Calendar, Clock, BookOpen, Trash2, Bot, Loader2, Target, Milestone } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import api from '../lib/api'

const SUBJECTS = [
  'Data Structures & Algorithms',
  'Operating Systems',
  'Database Management Systems',
  'Computer Networks',
  'Compiler Design',
  'Digital Logic',
  'Computer Organization'
]

export default function StudyPlanPage() {
  const [plan, setPlan] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)

  // Form state
  const [exam, setExam] = useState('GATE-CS')
  const [examDate, setExamDate] = useState('')
  const [hours, setHours] = useState(3)
  const [selectedSubjects, setSelectedSubjects] = useState([])

  useEffect(() => {
    fetchPlan()
  }, [])

  const fetchPlan = async () => {
    try {
      const res = await api.get('/study-plan')
      setPlan(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async (e) => {
    e.preventDefault()
    if (selectedSubjects.length === 0) return alert('Select at least one subject')
    
    setGenerating(true)
    try {
      const res = await api.post('/study-plan/generate', {
        exam,
        exam_date: examDate || null,
        hours_per_day: hours,
        subjects: selectedSubjects
      })
      setPlan(res.data)
    } catch (err) {
      console.error(err)
      alert('Failed to generate study plan. Make sure AI provider is configured.')
    } finally {
      setGenerating(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete your current study plan?')) return
    try {
      await api.delete('/study-plan')
      setPlan(null)
    } catch (err) {
      console.error(err)
    }
  }

  const toggleSubject = (sub) => {
    setSelectedSubjects(prev => 
      prev.includes(sub) ? prev.filter(s => s !== sub) : [...prev, sub]
    )
  }

  if (loading) {
    return <div className="flex h-full items-center justify-center text-primary-500"><Loader2 className="animate-spin w-8 h-8" /></div>
  }

  if (!plan) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-6">
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-8 shadow-xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 bg-primary-900/40 border border-primary-500/30 rounded-xl flex items-center justify-center">
              <Bot className="text-primary-400 w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">AI Study Plan Generator</h1>
              <p className="text-slate-400">Let AlgoGuru build a customized timeline for you.</p>
            </div>
          </div>

          <form onSubmit={handleGenerate} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Target Exam</label>
                <input 
                  type="text" 
                  value={exam}
                  onChange={e => setExam(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-primary-500 outline-none"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Exam Date (Optional)</label>
                <input 
                  type="date" 
                  value={examDate}
                  onChange={e => setExamDate(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-slate-300 focus:border-primary-500 outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary-400" />
                Study Hours Per Day: {hours}h
              </label>
              <input 
                type="range" min="1" max="14" 
                value={hours} onChange={e => setHours(Number(e.target.value))}
                className="w-full accent-primary-500"
              />
            </div>

            <div className="space-y-3">
              <label className="text-sm font-semibold text-slate-300">Subjects to Cover</label>
              <div className="flex flex-wrap gap-2">
                {SUBJECTS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSubject(s)}
                    className={`px-3 py-1.5 rounded-lg text-sm border font-medium transition-colors ${
                      selectedSubjects.includes(s) 
                        ? 'bg-primary-900/50 border-primary-500 text-white' 
                        : 'bg-dark-900 border-dark-600 text-slate-400 hover:border-dark-500'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={generating || selectedSubjects.length === 0}
              className="w-full py-4 mt-4 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-bold text-lg flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50"
            >
              {generating ? (
                <><Loader2 className="animate-spin w-5 h-5" /> Generating...</>
              ) : (
                <><Bot className="w-5 h-5" /> Generate My Plan</>
              )}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // View Plan
  const data = plan.plan_data
  return (
    <div className="max-w-5xl mx-auto py-8 px-6 space-y-8">
      {/* Header */}
      <div className="bg-dark-800 border border-dark-600 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold text-white">{plan.exam} Master Plan</h1>
            <span className="bg-primary-900/40 text-primary-400 text-xs font-bold px-2.5 py-1 rounded-md border border-primary-500/30">
              {plan.hours_per_day}h / day
            </span>
          </div>
          <p className="text-slate-400 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> 
            {plan.exam_date ? new Date(plan.exam_date).toLocaleDateString() : `${data.total_weeks} Weeks Duration`}
          </p>
        </div>
        <button 
          onClick={handleDelete}
          className="flex items-center gap-2 px-4 py-2 bg-red-900/20 text-red-400 border border-red-900/50 hover:bg-red-900/40 rounded-xl transition-colors text-sm font-semibold"
        >
          <Trash2 className="w-4 h-4" /> Delete Plan
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Weekly Timeline */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-accent-400" /> Weekly Breakdown
          </h2>
          
          <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-dark-600 before:to-transparent">
            {data.weekly_plan?.map((week, idx) => (
              <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border border-dark-600 bg-dark-900 text-slate-300 group-[.is-active]:bg-primary-900 group-[.is-active]:text-primary-400 group-[.is-active]:border-primary-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 font-bold z-10">
                  {week.week_number}
                </div>
                
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-dark-800 border border-dark-600 p-5 rounded-2xl shadow">
                  <h3 className="font-bold text-white mb-3">Week {week.week_number}</h3>
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Focus Areas</h4>
                      <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
                        {week.focus_areas?.map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Goals</h4>
                      <ul className="list-disc list-inside text-sm text-primary-300/80 space-y-1">
                        {week.goals?.map((item, i) => <li key={i}>{item}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Milestones */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Milestone className="w-5 h-5 text-accent-400" /> Milestones
          </h2>
          <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6">
            <div className="space-y-6">
              {data.milestones?.map((ms, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-accent-900/30 border border-accent-500/50 flex items-center justify-center text-accent-400 font-bold text-sm shrink-0">
                      M{ms.month || idx+1}
                    </div>
                    {idx !== data.milestones.length - 1 && (
                      <div className="w-px h-full bg-dark-600 mt-2"></div>
                    )}
                  </div>
                  <div className="pt-1 pb-4">
                    <p className="text-slate-300 text-sm">{ms.goal}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
