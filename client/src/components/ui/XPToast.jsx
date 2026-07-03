import { motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { toast } from 'react-hot-toast'
import clsx from 'clsx'

export default function XPToast({ xp, reason, t, badge }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50, scale: 0.3 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
      className={clsx(
        "max-w-md w-full bg-dark-800 shadow-2xl rounded-2xl pointer-events-auto flex ring-1 ring-black/5 overflow-hidden border",
        t.visible ? 'animate-enter' : 'animate-leave',
        badge ? 'border-primary-500/50' : 'border-dark-600'
      )}
    >
      {/* Glow background */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary-900/20 to-accent-900/20 pointer-events-none" />

      <div className="flex-1 w-0 p-4 relative z-10">
        <div className="flex items-start">
          <div className="flex-shrink-0 pt-0.5">
            <div className="w-10 h-10 rounded-full bg-primary-900/40 border border-primary-500/30 flex items-center justify-center">
              {badge ? (
                <span className="text-2xl">{badge}</span>
              ) : (
                <Sparkles className="h-5 w-5 text-primary-400" />
              )}
            </div>
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-bold text-white uppercase tracking-wider">
              {badge ? 'Badge Earned!' : 'XP Gained!'}
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {reason || 'You earned some experience points.'}
            </p>
          </div>
          <div className="ml-4 flex-shrink-0 flex items-center gap-3">
            <span className="text-lg font-black text-primary-400">
              +{xp} XP
            </span>
          </div>
        </div>
      </div>
      <div className="flex border-l border-dark-600 relative z-10 bg-dark-900/50">
        <button
          onClick={() => toast.dismiss(t.id)}
          className="w-full border border-transparent rounded-none rounded-r-2xl p-4 flex items-center justify-center text-sm font-medium text-slate-500 hover:text-white hover:bg-dark-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  )
}

export const showXPToast = (xp, reason, badge = null) => {
  toast.custom((t) => (
    <XPToast t={t} xp={xp} reason={reason} badge={badge} />
  ), {
    duration: 4000,
    position: 'top-center'
  })
}
