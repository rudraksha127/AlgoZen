import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Skull, Heart, Shield, Swords, Trophy, ArrowRight, Loader2, Zap } from 'lucide-react'
import api from '../lib/api'
import clsx from 'clsx'
import { showXPToast } from '../components/ui/XPToast'

export default function BossBattlePage() {
  const [phase, setPhase] = useState('select') // select | fighting | result
  const [bosses, setBosses] = useState([])
  const [loading, setLoading] = useState(true)

  // Fight state
  const [session, setSession] = useState(null)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [bossHp, setBossHp] = useState(0)
  const [bossMaxHp, setBossMaxHp] = useState(0)
  const [lives, setLives] = useState(3)
  const [lastResult, setLastResult] = useState(null) // { is_correct, explanation, ... }
  const [fightStatus, setFightStatus] = useState('in_progress')
  const [xpEarned, setXpEarned] = useState(0)
  const [answering, setAnswering] = useState(false)

  useEffect(() => {
    fetchBosses()
  }, [])

  const fetchBosses = async () => {
    try {
      const res = await api.get('/boss/list')
      setBosses(res.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const startFight = async (bossId) => {
    try {
      setLoading(true)
      const res = await api.post('/boss/start', { boss_id: bossId })
      setSession(res.data)
      setBossHp(res.data.boss.hp)
      setBossMaxHp(res.data.boss.hp)
      setLives(res.data.player_lives)
      setCurrentIdx(0)
      setLastResult(null)
      setFightStatus('in_progress')
      setXpEarned(0)
      setPhase('fighting')
    } catch (err) {
      console.error(err)
      alert('Failed to start boss fight. Check if questions exist for this boss.')
    } finally {
      setLoading(false)
    }
  }

  const handleAnswer = async (selectedIdx) => {
    if (answering || lastResult) return
    setAnswering(true)
    try {
      const q = session.questions[currentIdx]
      const res = await api.post(`/boss/${session.session_id}/answer`, {
        question_id: q._id,
        selected_idx: selectedIdx
      })
      setLastResult(res.data)
      setBossHp(res.data.boss_hp)
      setLives(res.data.player_lives)
      setFightStatus(res.data.status)
      if (res.data.xp_earned) {
        setXpEarned(res.data.xp_earned)
        if (res.data.status === 'victory') {
          showXPToast(res.data.xp_earned, `Defeated ${session.boss.name}!`, session.boss.badge)
        } else {
          showXPToast(res.data.xp_earned, 'Good hit!')
        }
      }
    } catch (err) {
      console.error(err)
    } finally {
      setAnswering(false)
    }
  }

  const handleNext = () => {
    if (fightStatus !== 'in_progress') {
      setPhase('result')
      return
    }
    setLastResult(null)
    setCurrentIdx(prev => prev + 1)
  }

  // ──── BOSS SELECT ────
  if (phase === 'select') {
    if (loading) return <div className="flex h-full items-center justify-center"><Loader2 className="animate-spin text-primary-400 w-8 h-8" /></div>

    return (
      <div className="max-w-5xl mx-auto py-10 px-6">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-black text-white mb-2">⚔️ Boss Battles</h1>
          <p className="text-slate-400 text-lg">Defeat themed bosses to earn exclusive badges and massive XP</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {bosses.map(boss => (
            <motion.div
              key={boss.id}
              whileHover={{ scale: 1.03, y: -4 }}
              className={clsx(
                "relative bg-dark-800 border rounded-2xl p-6 cursor-pointer transition-all group overflow-hidden",
                boss.defeated ? "border-green-500/40" : "border-dark-600 hover:border-primary-500/50"
              )}
              onClick={() => startFight(boss.id)}
            >
              {/* Background glow */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary-900/10 to-accent-900/10 opacity-0 group-hover:opacity-100 transition-opacity" />

              <div className="relative z-10">
                <div className="text-5xl mb-4">{boss.badge}</div>
                <h3 className="text-xl font-bold text-white mb-1">{boss.name}</h3>
                <p className="text-slate-500 text-sm mb-4">{boss.subject}</p>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1 text-red-400">
                      <Heart size={14} /> {boss.hp} HP
                    </span>
                    <span className="flex items-center gap-1 text-slate-400">
                      <Swords size={14} /> {boss.questionCount} Qs
                    </span>
                  </div>
                  <span className="text-primary-400 font-bold">+{boss.xpReward} XP</span>
                </div>

                {boss.defeated && (
                  <div className="mt-4 flex items-center gap-2 text-green-400 text-sm font-bold bg-green-900/20 px-3 py-1.5 rounded-lg border border-green-500/30">
                    <Trophy size={14} /> Defeated!
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    )
  }

  // ──── FIGHTING ────
  if (phase === 'fighting' && session) {
    const q = session.questions[currentIdx]
    const hpPercent = Math.round((bossHp / bossMaxHp) * 100)

    return (
      <div className="max-w-3xl mx-auto py-6 px-4 flex flex-col h-full">
        {/* Boss HP Bar */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{session.boss.badge}</span>
              <div>
                <h2 className="text-lg font-bold text-white">{session.boss.name}</h2>
                <span className="text-xs text-slate-500">Question {currentIdx + 1} of {session.questions.length}</span>
              </div>
            </div>
            <div className="flex gap-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <Heart
                  key={i}
                  size={22}
                  className={i < lives ? "text-red-500 fill-red-500" : "text-dark-600"}
                />
              ))}
            </div>
          </div>

          {/* HP Bar */}
          <div className="relative h-5 bg-dark-900 rounded-full overflow-hidden border border-dark-600">
            <motion.div
              className={clsx(
                "h-full rounded-full",
                hpPercent > 50 ? "bg-gradient-to-r from-red-600 to-red-400" :
                hpPercent > 25 ? "bg-gradient-to-r from-orange-600 to-orange-400" :
                "bg-gradient-to-r from-green-600 to-green-400"
              )}
              initial={false}
              animate={{ width: `${hpPercent}%` }}
              transition={{ type: 'spring', damping: 15 }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow">
              {bossHp} / {bossMaxHp} HP
            </span>
          </div>
        </div>

        {/* Question */}
        <div className="bg-dark-800 border border-dark-600 rounded-2xl p-6 mb-6">
          <h3 className="text-xl font-bold text-white leading-relaxed">{q.question}</h3>
        </div>

        {/* Options */}
        <div className="space-y-3 flex-1">
          {q.options.map((opt, idx) => {
            let style = "bg-dark-800 border-dark-600 text-slate-300 hover:border-primary-500/50 hover:bg-dark-700"
            if (lastResult) {
              if (idx === lastResult.correct_idx) style = "bg-green-900/30 border-green-500 text-green-300"
              else if (idx === lastResult.selected_idx && !lastResult.is_correct) style = "bg-red-900/30 border-red-500 text-red-300"
              else style = "bg-dark-800 border-dark-600 text-slate-500"
            }

            return (
              <button
                key={idx}
                onClick={() => handleAnswer(idx)}
                disabled={!!lastResult || answering}
                className={`w-full text-left px-5 py-4 rounded-xl border-2 transition-all font-medium ${style}`}
              >
                {opt}
              </button>
            )
          })}
        </div>

        {/* Feedback + Next */}
        <AnimatePresence>
          {lastResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 space-y-4"
            >
              {/* Hit/Miss feedback */}
              <div className={clsx(
                "flex items-center gap-3 p-4 rounded-xl border",
                lastResult.is_correct
                  ? "bg-green-900/20 border-green-500/30 text-green-400"
                  : "bg-red-900/20 border-red-500/30 text-red-400"
              )}>
                {lastResult.is_correct ? (
                  <>
                    <Zap className="w-5 h-5" />
                    <span className="font-bold">Critical Hit! -{lastResult.damage_dealt} HP to {session.boss.name}</span>
                  </>
                ) : (
                  <>
                    <Skull className="w-5 h-5" />
                    <span className="font-bold">Missed! You lost a life</span>
                  </>
                )}
              </div>

              {lastResult.explanation && (
                <div className="bg-dark-900 border border-dark-600 rounded-xl p-4">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Explanation</span>
                  <p className="text-slate-300 text-sm mt-1">{lastResult.explanation}</p>
                </div>
              )}

              <button
                onClick={handleNext}
                className="w-full py-3 bg-white text-dark-900 font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-slate-200 transition-colors"
              >
                {fightStatus !== 'in_progress' ? 'See Results' : 'Next Question'}
                <ArrowRight size={18} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }

  // ──── RESULT ────
  if (phase === 'result') {
    const isVictory = fightStatus === 'victory'
    return (
      <div className="max-w-xl mx-auto py-16 px-6 text-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 10 }}
          className="bg-dark-800 border border-dark-600 rounded-3xl p-10 shadow-2xl"
        >
          <div className="text-7xl mb-6">{isVictory ? '🏆' : '💀'}</div>
          <h1 className={clsx(
            "text-4xl font-black mb-3",
            isVictory ? "text-green-400" : "text-red-400"
          )}>
            {isVictory ? 'VICTORY!' : 'DEFEATED'}
          </h1>
          <p className="text-slate-400 text-lg mb-8">
            {isVictory
              ? `You defeated ${session.boss.name}! Badge earned!`
              : `${session.boss.name} was too strong this time. Try again!`
            }
          </p>

          {isVictory && (
            <div className="bg-primary-900/20 border border-primary-500/30 rounded-2xl p-6 mb-8">
              <div className="text-5xl mb-2">{session.boss.badge}</div>
              <p className="text-primary-400 font-bold text-xl">+{xpEarned} XP</p>
            </div>
          )}

          <div className="flex gap-4 justify-center">
            <button
              onClick={() => { setPhase('select'); fetchBosses() }}
              className="px-6 py-3 bg-dark-700 hover:bg-dark-600 text-white rounded-xl font-bold transition-colors"
            >
              Back to Bosses
            </button>
            {!isVictory && (
              <button
                onClick={() => startFight(session.boss.id)}
                className="px-6 py-3 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
              >
                Retry Fight
              </button>
            )}
          </div>
        </motion.div>
      </div>
    )
  }

  return null
}
