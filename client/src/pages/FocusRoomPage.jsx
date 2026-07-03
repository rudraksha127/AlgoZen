import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, Pause, RotateCcw, Coffee, Brain, Timer, Volume2, VolumeX } from 'lucide-react'
import clsx from 'clsx'

const MODES = {
  focus: { label: 'Focus', minutes: 25, color: 'primary' },
  short: { label: 'Short Break', minutes: 5, color: 'green' },
  long: { label: 'Long Break', minutes: 15, color: 'blue' }
}

export default function FocusRoomPage() {
  const [mode, setMode] = useState('focus')
  const [timeLeft, setTimeLeft] = useState(MODES.focus.minutes * 60)
  const [isRunning, setIsRunning] = useState(false)
  const [sessions, setSessions] = useState(0)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const intervalRef = useRef(null)

  const totalSeconds = MODES[mode].minutes * 60
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100
  const minutes = Math.floor(timeLeft / 60)
  const seconds = timeLeft % 60

  const playSound = useCallback(() => {
    if (!soundEnabled) return
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.frequency.value = 800
      gain.gain.value = 0.3
      osc.start()
      setTimeout(() => {
        osc.stop()
        ctx.close()
      }, 300)
    } catch (e) { /* ignore audio errors */ }
  }, [soundEnabled])

  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1)
      }, 1000)
    } else if (timeLeft === 0) {
      setIsRunning(false)
      playSound()
      if (mode === 'focus') {
        setSessions(prev => prev + 1)
        // Auto-switch to break
        const nextMode = (sessions + 1) % 4 === 0 ? 'long' : 'short'
        setMode(nextMode)
        setTimeLeft(MODES[nextMode].minutes * 60)
      } else {
        setMode('focus')
        setTimeLeft(MODES.focus.minutes * 60)
      }
    }

    return () => clearInterval(intervalRef.current)
  }, [isRunning, timeLeft, mode, sessions, playSound])

  const switchMode = (newMode) => {
    setIsRunning(false)
    setMode(newMode)
    setTimeLeft(MODES[newMode].minutes * 60)
  }

  const reset = () => {
    setIsRunning(false)
    setTimeLeft(MODES[mode].minutes * 60)
  }

  const colorMap = {
    primary: { ring: 'stroke-primary-500', bg: 'bg-primary-900/20', border: 'border-primary-500/30', text: 'text-primary-400' },
    green: { ring: 'stroke-green-500', bg: 'bg-green-900/20', border: 'border-green-500/30', text: 'text-green-400' },
    blue: { ring: 'stroke-blue-500', bg: 'bg-blue-900/20', border: 'border-blue-500/30', text: 'text-blue-400' }
  }
  const colors = colorMap[MODES[mode].color]

  // SVG circle params
  const radius = 140
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (progress / 100) * circumference

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] px-4 py-8">
      {/* Mode Tabs */}
      <div className="flex gap-2 mb-12 bg-dark-800 p-1.5 rounded-xl border border-dark-600">
        {Object.entries(MODES).map(([key, val]) => (
          <button
            key={key}
            onClick={() => switchMode(key)}
            className={clsx(
              "px-5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2",
              mode === key
                ? `${colors.bg} ${colors.text} ${colors.border} border`
                : "text-slate-500 hover:text-white"
            )}
          >
            {key === 'focus' ? <Brain size={14} /> : <Coffee size={14} />}
            {val.label}
          </button>
        ))}
      </div>

      {/* Timer Circle */}
      <div className="relative w-80 h-80 mb-10">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 320 320">
          {/* Background circle */}
          <circle cx="160" cy="160" r={radius} fill="none" stroke="currentColor" className="text-dark-700" strokeWidth="8" />
          {/* Progress circle */}
          <motion.circle
            cx="160" cy="160" r={radius}
            fill="none"
            className={colors.ring}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={false}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </svg>

        {/* Time Display */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-6xl font-black text-white tracking-tight tabular-nums">
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </span>
          <span className={`text-sm font-semibold ${colors.text} uppercase tracking-widest mt-2`}>
            {MODES[mode].label}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4 mb-10">
        <button
          onClick={reset}
          className="p-3 bg-dark-800 border border-dark-600 rounded-xl text-slate-400 hover:text-white hover:bg-dark-700 transition-colors"
          title="Reset"
        >
          <RotateCcw size={20} />
        </button>

        <motion.button
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsRunning(!isRunning)}
          className={clsx(
            "w-16 h-16 rounded-full flex items-center justify-center text-white font-bold shadow-lg transition-all",
            isRunning
              ? "bg-dark-700 hover:bg-dark-600 border border-dark-500"
              : "bg-gradient-to-r from-primary-600 to-accent-600 hover:opacity-90"
          )}
        >
          {isRunning ? <Pause size={24} /> : <Play size={24} className="ml-0.5" />}
        </motion.button>

        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-3 bg-dark-800 border border-dark-600 rounded-xl text-slate-400 hover:text-white hover:bg-dark-700 transition-colors"
          title={soundEnabled ? "Mute" : "Unmute"}
        >
          {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
        </button>
      </div>

      {/* Session Counter */}
      <div className="bg-dark-800 border border-dark-600 rounded-2xl px-8 py-4 flex items-center gap-6">
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{sessions}</div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mt-0.5">Sessions</div>
        </div>
        <div className="w-px h-10 bg-dark-600" />
        <div className="text-center">
          <div className="text-2xl font-bold text-primary-400">{sessions * MODES.focus.minutes}m</div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mt-0.5">Focus Time</div>
        </div>
        <div className="w-px h-10 bg-dark-600" />
        <div className="flex gap-1">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className={clsx(
                "w-3 h-3 rounded-full",
                i < (sessions % 4) ? "bg-primary-500" : "bg-dark-600"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
