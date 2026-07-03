import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, X, ArrowRight, BrainCircuit, Trophy, Timer, XCircle } from 'lucide-react'
import api from '../lib/api'
import clsx from 'clsx'
import { showXPToast } from '../components/ui/XPToast'

const SUBJECTS = ['Computer Science', 'Data Structures', 'Operating Systems', 'Databases', 'Computer Networks', 'OOPs']

export default function QuizPage() {
  const [phase, setPhase] = useState('setup') // setup, playing, results
  const [loading, setLoading] = useState(false)
  
  // Setup state
  const [subject, setSubject] = useState('Computer Science')
  const [difficulty, setDifficulty] = useState('mixed')
  const [count, setCount] = useState(10)

  // Playing state
  const [session, setSession] = useState(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState([]) // [{ question_id, selected_idx, time_taken_ms }]
  const [questionStartTime, setQuestionStartTime] = useState(0)
  
  // Results state
  const [results, setResults] = useState(null)

  const startQuiz = async () => {
    try {
      setLoading(true)
      const res = await api.post('/quiz/generate', { subject, difficulty, count })
      setSession(res.data)
      setAnswers([])
      setCurrentIdx(0)
      setQuestionStartTime(Date.now())
      setPhase('playing')
    } catch (err) {
      console.error('Error starting quiz:', err)
      alert('Failed to generate quiz. Check if questions exist for this criteria.')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectOption = (idx) => {
    if (answers[currentIdx] !== undefined) return // already answered this question

    const timeTaken = Date.now() - questionStartTime
    const newAnswers = [...answers]
    newAnswers[currentIdx] = {
      question_id: session.questions[currentIdx]._id,
      selected_idx: idx,
      time_taken_ms: timeTaken
    }
    setAnswers(newAnswers)
  }

  const handleNext = async () => {
    if (currentIdx < session.questions.length - 1) {
      setCurrentIdx(prev => prev + 1)
      setQuestionStartTime(Date.now())
    } else {
      // Submit quiz
      try {
        setLoading(true)
        const totalTime = answers.reduce((acc, curr) => acc + curr.time_taken_ms, 0)
        const res = await api.post(`/quiz/${session.session_id}/submit`, {
          answers,
          time_taken_ms: totalTime
        })
        
        // Fetch detailed results
        const detailRes = await api.get(`/quiz/${session.session_id}/results`)
        setResults(detailRes.data)
        setPhase('results')
        
        if (detailRes.data.xp_earned > 0) {
          showXPToast(detailRes.data.xp_earned, `Scored ${detailRes.data.score}% on ${subject} Quiz`)
        }
      } catch (err) {
        console.error('Error submitting quiz:', err)
        alert('Failed to submit quiz.')
      } finally {
        setLoading(false)
      }
    }
  }

  if (phase === 'setup') {
    return (
      <div className="max-w-2xl mx-auto py-12 px-6">
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-8 space-y-8 shadow-xl">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 bg-primary-900/50 rounded-full flex items-center justify-center mx-auto border border-primary-500/30">
              <BrainCircuit className="text-primary-400 w-8 h-8" />
            </div>
            <h1 className="text-3xl font-bold text-white">Sprint Quiz</h1>
            <p className="text-slate-400">Test your knowledge with AI-curated MCQs</p>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-300">Subject</label>
              <select 
                value={subject} 
                onChange={e => setSubject(e.target.value)}
                className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-primary-500 focus:ring-1 focus:ring-primary-500 outline-none transition-all"
              >
                <option value="">Any Subject</option>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-300">Difficulty</label>
                <select 
                  value={difficulty} 
                  onChange={e => setDifficulty(e.target.value)}
                  className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-primary-500 outline-none"
                >
                  <option value="mixed">Mixed</option>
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
                  className="w-full bg-dark-900 border border-dark-600 rounded-xl px-4 py-3 text-white focus:border-primary-500 outline-none"
                >
                  <option value={5}>5 Questions</option>
                  <option value={10}>10 Questions</option>
                  <option value={20}>20 Questions</option>
                </select>
              </div>
            </div>

            <button
              onClick={startQuiz}
              disabled={loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-primary-600 to-accent-600 text-white font-bold text-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex justify-center"
            >
              {loading ? 'Generating...' : 'Start Sprint'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'playing' && session) {
    const q = session.questions[currentIdx]
    const currentAnswer = answers[currentIdx]
    const isAnswered = currentAnswer !== undefined
    const isLast = currentIdx === session.questions.length - 1

    return (
      <div className="max-w-3xl mx-auto py-8 px-4 h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="bg-dark-800 px-4 py-1.5 rounded-full border border-dark-600">
              <span className="text-slate-400 font-medium text-sm">Question {currentIdx + 1} of {session.questions.length}</span>
            </div>
            <div className="bg-primary-900/30 px-3 py-1 rounded-full border border-primary-500/30 text-primary-400 text-xs font-bold uppercase tracking-wide">
              {q.subject}
            </div>
          </div>
          <div className="w-1/3 bg-dark-800 rounded-full h-2 overflow-hidden border border-dark-600">
            <div 
              className="bg-primary-500 h-full transition-all duration-300"
              style={{ width: `${((currentIdx + 1) / session.questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 sm:p-8 mb-6 shadow-lg">
          <h2 className="text-xl sm:text-2xl font-bold text-white leading-relaxed">
            {q.question}
          </h2>
        </div>

        {/* Options */}
        <div className="space-y-3 flex-1">
          {q.options.map((opt, idx) => {
            const isSelected = isAnswered && currentAnswer.selected_idx === idx
            return (
              <button
                key={idx}
                onClick={() => handleSelectOption(idx)}
                disabled={isAnswered}
                className={clsx(
                  "w-full text-left px-6 py-4 rounded-xl border-2 transition-all font-medium text-lg flex items-center justify-between group",
                  isAnswered 
                    ? isSelected 
                      ? "bg-primary-900/40 border-primary-500 text-white" 
                      : "bg-dark-800 border-dark-600 text-slate-500"
                    : "bg-dark-800 border-dark-600 text-slate-300 hover:border-primary-500/50 hover:bg-dark-700 cursor-pointer"
                )}
              >
                <span>{opt}</span>
                {!isAnswered && (
                  <div className="w-5 h-5 rounded-full border-2 border-slate-600 group-hover:border-primary-500/50 flex-shrink-0" />
                )}
                {isSelected && (
                  <div className="w-5 h-5 rounded-full bg-primary-500 flex items-center justify-center flex-shrink-0">
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="mt-8 flex justify-end h-14">
          <AnimatePresence>
            {isAnswered && (
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleNext}
                disabled={loading}
                className="flex items-center gap-2 bg-white text-dark-900 font-bold px-8 py-3 rounded-xl hover:bg-slate-200 transition-colors"
              >
                {loading ? 'Loading...' : isLast ? 'Finish Quiz' : 'Next Question'}
                <ArrowRight size={18} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    )
  }

  if (phase === 'results' && results) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4 space-y-8">
        <div className="bg-dark-800 border border-dark-600 rounded-3xl p-8 sm:p-12 text-center shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12">
            <Trophy size={200} />
          </div>
          
          <h1 className="text-4xl font-black text-white mb-2">Quiz Complete!</h1>
          <p className="text-slate-400 text-lg mb-10">Here's how you performed</p>
          
          <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto relative z-10">
            <div className="bg-dark-900 border border-dark-600 rounded-2xl p-6">
              <div className="text-4xl font-bold text-white mb-1">{results.score}%</div>
              <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Score</div>
            </div>
            <div className="bg-primary-900/20 border border-primary-500/30 rounded-2xl p-6">
              <div className="text-4xl font-bold text-primary-400 mb-1">+{results.xp_earned}</div>
              <div className="text-primary-500/70 text-sm font-medium uppercase tracking-wider">XP Earned</div>
            </div>
            <div className="bg-dark-900 border border-dark-600 rounded-2xl p-6">
              <div className="text-4xl font-bold text-white mb-1">
                {Math.floor(results.total_time_ms / 60000)}m {Math.floor((results.total_time_ms % 60000) / 1000)}s
              </div>
              <div className="text-slate-400 text-sm font-medium uppercase tracking-wider">Time Taken</div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-bold text-white">Review Answers</h2>
          {results.questions.map((q, i) => (
            <div key={q._id} className={clsx(
              "border rounded-2xl p-6",
              q.is_correct ? "bg-green-900/10 border-green-500/30" : "bg-red-900/10 border-red-500/30"
            )}>
              <div className="flex items-start gap-4 mb-4">
                <div className="mt-1">
                  {q.is_correct ? <Check className="text-green-500" /> : <XCircle className="text-red-500" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{i+1}. {q.question}</h3>
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-10 mb-4">
                {q.options.map((opt, idx) => {
                  let style = "bg-dark-900 border border-dark-600 text-slate-400"
                  if (idx === q.correct_idx) style = "bg-green-900/30 border-green-500 text-green-300"
                  else if (idx === q.user_selected_idx && !q.is_correct) style = "bg-red-900/30 border-red-500 text-red-300"
                  
                  return (
                    <div key={idx} className={`px-4 py-3 rounded-xl text-sm font-medium ${style}`}>
                      {opt}
                    </div>
                  )
                })}
              </div>
              
              <div className="pl-10">
                <div className="bg-dark-900 rounded-xl p-4 border border-dark-600">
                  <span className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1 block">Explanation</span>
                  <p className="text-slate-300 text-sm leading-relaxed">{q.explanation}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="flex justify-center pt-8">
          <button 
            onClick={() => setPhase('setup')}
            className="px-8 py-3 bg-dark-700 hover:bg-dark-600 text-white rounded-xl font-bold transition-colors"
          >
            Start Another Quiz
          </button>
        </div>
      </div>
    )
  }

  return null
}
