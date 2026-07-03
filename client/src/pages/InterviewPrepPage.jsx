import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Send, Loader2, MessageSquare, Star, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react'
import api from '../lib/api'
import clsx from 'clsx'

const TOPICS = [
  'Data Structures & Algorithms',
  'Operating Systems',
  'Database Management Systems',
  'Computer Networks',
  'Object-Oriented Programming',
  'System Design Basics'
]

export default function InterviewPrepPage() {
  const [phase, setPhase] = useState('setup') // setup | interview | review
  const [loading, setLoading] = useState(false)

  // Setup
  const [topic, setTopic] = useState('Data Structures & Algorithms')
  const [difficulty, setDifficulty] = useState('medium')
  const [count, setCount] = useState(3)

  // Interview
  const [session, setSession] = useState(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [grading, setGrading] = useState(null)
  const [allGradings, setAllGradings] = useState([])

  const startInterview = async () => {
    setLoading(true)
    try {
      const res = await api.post('/interview/generate', { topic, difficulty, count })
      setSession(res.data)
      setCurrentIdx(0)
      setAnswer('')
      setGrading(null)
      setAllGradings([])
      setPhase('interview')
    } catch (err) {
      console.error(err)
      alert('Failed to generate interview. Make sure AI provider is configured.')
    } finally {
      setLoading(false)
    }
  }

  const submitAnswer = async () => {
    if (!answer.trim()) return
    setLoading(true)
    try {
      const res = await api.post(`/interview/${session._id}/answer`, {
        question_index: currentIdx,
        user_answer: answer
      })
      setGrading(res.data.grading)
      setAllGradings(prev => [...prev, { ...res.data.grading, question: session.questions[currentIdx].question, answer }])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleNext = () => {
    if (currentIdx < session.questions.length - 1) {
      setCurrentIdx(prev => prev + 1)
      setAnswer('')
      setGrading(null)
    } else {
      setPhase('review')
    }
  }

  // ──── SETUP ────
  if (phase === 'setup') {
    return (
      <div className="max-w-2xl mx-auto py-12 px-6">
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-8 shadow-xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-accent-900/30 rounded-full flex items-center justify-center mx-auto mb-4 border border-accent-500/30">
              <Mic className="text-accent-400 w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold text-white">Mock Interview</h1>
            <p className="text-slate-400">AI-powered technical interview practice with instant feedback</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-300">Topic</label>
              <select
                value={topic}
                onChange={e => setTopic(e.target.value)}
                className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-accent-500 outline-none"
              >
                {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={e => setDifficulty(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-accent-500 outline-none"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Questions</label>
                <select
                  value={count}
                  onChange={e => setCount(Number(e.target.value))}
                  className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-accent-500 outline-none"
                >
                  <option value={3}>3 Questions</option>
                  <option value={5}>5 Questions</option>
                </select>
              </div>
            </div>

            <button
              onClick={startInterview}
              disabled={loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-accent-600 to-primary-600 text-white font-bold text-lg hover:opacity-90 disabled:opacity-50 flex justify-center items-center gap-2"
            >
              {loading ? <><Loader2 className="animate-spin w-5 h-5" /> Generating...</> : <><Mic className="w-5 h-5" /> Start Interview</>}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ──── INTERVIEW ────
  if (phase === 'interview' && session) {
    const q = session.questions[currentIdx]
    const isLast = currentIdx === session.questions.length - 1

    return (
      <div className="max-w-3xl mx-auto py-8 px-4 flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <span className="bg-accent-900/30 text-accent-400 text-xs font-bold px-3 py-1 rounded-full border border-accent-500/30 uppercase tracking-wider">
              {topic}
            </span>
            <span className="text-slate-500 text-sm">Question {currentIdx + 1} of {session.questions.length}</span>
          </div>
          <div className="w-1/3 bg-dark-800 rounded-full h-2 overflow-hidden border border-dark-600">
            <div
              className="bg-accent-500 h-full transition-all duration-300"
              style={{ width: `${((currentIdx + 1) / session.questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Interviewer Question */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-accent-900/50 border border-accent-500/30 flex items-center justify-center shrink-0">
              <MessageSquare className="text-accent-400 w-5 h-5" />
            </div>
            <div>
              <span className="text-xs text-accent-400 font-bold uppercase tracking-wider">Interviewer</span>
              <h2 className="text-lg font-bold text-white mt-1 leading-relaxed">{q.question}</h2>
            </div>
          </div>
        </div>

        {/* Answer Box */}
        {!grading && (
          <div className="flex-1 flex flex-col">
            <textarea
              value={answer}
              onChange={e => setAnswer(e.target.value)}
              placeholder="Type your answer here... Be thorough and explain your reasoning."
              className="flex-1 min-h-[200px] bg-dark-900 border border-dark-600 rounded-2xl p-5 text-white placeholder-slate-600 resize-none focus:border-accent-500 outline-none text-sm leading-relaxed"
            />
            <button
              onClick={submitAnswer}
              disabled={loading || !answer.trim()}
              className="mt-4 w-full py-3 bg-accent-600 hover:bg-accent-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              {loading ? <><Loader2 className="animate-spin w-5 h-5" /> Grading...</> : <><Send className="w-5 h-5" /> Submit Answer</>}
            </button>
          </div>
        )}

        {/* Grading Result */}
        <AnimatePresence>
          {grading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex-1 space-y-4"
            >
              {/* Score */}
              <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-bold text-slate-400 uppercase tracking-wider">AI Score</span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: grading.max_score }).map((_, i) => (
                      <Star key={i} size={16} className={i < grading.score ? "text-yellow-400 fill-yellow-400" : "text-dark-600"} />
                    ))}
                    <span className="text-white font-bold ml-2">{grading.score}/{grading.max_score}</span>
                  </div>
                </div>
                <p className="text-slate-300 text-sm">{grading.feedback}</p>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {grading.strengths?.length > 0 && (
                  <div className="bg-green-900/10 border border-green-500/20 rounded-xl p-4">
                    <h4 className="text-green-400 text-xs font-bold uppercase tracking-wider mb-2">Strengths</h4>
                    <ul className="space-y-1">
                      {grading.strengths.map((s, i) => (
                        <li key={i} className="text-green-300/80 text-sm">✓ {s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {grading.improvements?.length > 0 && (
                  <div className="bg-orange-900/10 border border-orange-500/20 rounded-xl p-4">
                    <h4 className="text-orange-400 text-xs font-bold uppercase tracking-wider mb-2">To Improve</h4>
                    <ul className="space-y-1">
                      {grading.improvements.map((s, i) => (
                        <li key={i} className="text-orange-300/80 text-sm">→ {s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <button
                onClick={handleNext}
                className="w-full py-3 bg-white text-dark-900 font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors"
              >
                {isLast ? 'See Full Review' : 'Next Question'}
                <ArrowRight size={18} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // ──── REVIEW ────
  if (phase === 'review') {
    const avgScore = allGradings.length > 0
      ? Math.round(allGradings.reduce((acc, g) => acc + (g.score / g.max_score) * 100, 0) / allGradings.length)
      : 0

    return (
      <div className="max-w-3xl mx-auto py-8 px-4 space-y-8">
        <div className="bg-dark-800 border border-dark-600 rounded-3xl p-8 text-center">
          <h1 className="text-3xl font-black text-white mb-2">Interview Complete</h1>
          <div className="text-6xl font-black text-accent-400 my-6">{avgScore}%</div>
          <p className="text-slate-400">Average interview score across {allGradings.length} questions</p>
        </div>

        <div className="space-y-4">
          {allGradings.map((g, i) => (
            <div key={i} className="bg-dark-800 border border-dark-600 rounded-2xl p-6">
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-white font-bold text-sm flex-1">{i + 1}. {g.question}</h3>
                <span className="text-accent-400 font-bold shrink-0 ml-4">{g.score}/{g.max_score}</span>
              </div>
              <p className="text-slate-500 text-xs mb-2">Your answer:</p>
              <p className="text-slate-300 text-sm bg-dark-900 p-3 rounded-lg mb-3">{g.answer}</p>
              <p className="text-slate-400 text-sm">{g.feedback}</p>
            </div>
          ))}
        </div>

        <div className="flex justify-center pt-4">
          <button
            onClick={() => setPhase('setup')}
            className="px-8 py-3 bg-dark-700 hover:bg-dark-600 text-white rounded-xl font-bold transition-colors"
          >
            Start Another Interview
          </button>
        </div>
      </div>
    )
  }

  return null
}
