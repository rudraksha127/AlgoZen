import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import QuizSession from '../models/QuizSession.js'
import BossSession from '../models/BossSession.js'
import WrongAnswer from '../models/WrongAnswer.js'
import XPLog from '../models/XPLog.js'
import User from '../models/User.js'

const router = express.Router()

// GET /api/analytics/overview
// Returns high-level stats for the authenticated user
router.get('/overview', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id

    const [
      totalQuizzes,
      completedQuizzes,
      totalBossBattles,
      bossWins,
      mistakeCount,
      masteredCount,
      xpLogs
    ] = await Promise.all([
      QuizSession.countDocuments({ user_id: userId }),
      QuizSession.countDocuments({ user_id: userId, status: 'completed' }),
      BossSession.countDocuments({ user_id: userId }),
      BossSession.countDocuments({ user_id: userId, result: 'win' }),
      WrongAnswer.countDocuments({ user_id: userId, archived: false }),
      WrongAnswer.countDocuments({ user_id: userId, archived: true }),
      XPLog.find({ user_id: userId }).sort({ createdAt: -1 }).limit(50).lean()
    ])

    // Calculate average quiz score
    const scoreAgg = await QuizSession.aggregate([
      { $match: { user_id: userId, status: 'completed' } },
      { $group: { _id: null, avgScore: { $avg: '$score' }, totalTime: { $sum: '$total_time_ms' } } }
    ])

    const avgScore = scoreAgg[0]?.avgScore ?? 0
    const totalStudyTimeMs = scoreAgg[0]?.totalTime ?? 0

    // User info
    const user = await User.findById(userId).select('xp level streak').lean()

    res.json({
      quizzes: { total: totalQuizzes, completed: completedQuizzes, avgScore: Math.round(avgScore) },
      bossBattles: { total: totalBossBattles, wins: bossWins },
      mistakes: { pending: mistakeCount, mastered: masteredCount },
      xp: user?.xp ?? 0,
      level: user?.level ?? 1,
      streak: user?.streak?.current ?? 0,
      totalStudyTimeMs,
      recentXP: xpLogs.slice(0, 10)
    })
  } catch (err) {
    console.error('Analytics overview error:', err)
    res.status(500).json({ error: 'Failed to load analytics' })
  }
})

// GET /api/analytics/subject-breakdown
// Returns per-subject accuracy from completed quizzes
router.get('/subject-breakdown', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id

    const breakdown = await QuizSession.aggregate([
      { $match: { user_id: userId, status: 'completed' } },
      { $unwind: '$answers' },
      {
        $group: {
          _id: '$subject',
          totalAnswered: { $sum: 1 },
          correctAnswers: { $sum: { $cond: ['$answers.is_correct', 1, 0] } },
          avgTimeMs: { $avg: '$answers.time_taken_ms' }
        }
      },
      {
        $project: {
          subject: '$_id',
          _id: 0,
          totalAnswered: 1,
          correctAnswers: 1,
          accuracy: {
            $cond: [
              { $gt: ['$totalAnswered', 0] },
              { $round: [{ $multiply: [{ $divide: ['$correctAnswers', '$totalAnswered'] }, 100] }, 1] },
              0
            ]
          },
          avgTimeMs: { $round: ['$avgTimeMs', 0] }
        }
      },
      { $sort: { totalAnswered: -1 } }
    ])

    res.json(breakdown)
  } catch (err) {
    console.error('Subject breakdown error:', err)
    res.status(500).json({ error: 'Failed to load subject breakdown' })
  }
})

// GET /api/analytics/weekly-activity
// Returns questions answered per day for the last 7 days
router.get('/weekly-activity', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const activity = await QuizSession.aggregate([
      {
        $match: {
          user_id: userId,
          status: 'completed',
          completed_at: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completed_at' } },
          quizzesTaken: { $sum: 1 },
          questionsAnswered: { $sum: { $size: '$answers' } },
          avgScore: { $avg: '$score' },
          totalTimeMs: { $sum: '$total_time_ms' }
        }
      },
      { $sort: { _id: 1 } }
    ])

    // Fill in missing days with zeros
    const days = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' })
      const existing = activity.find(a => a._id === dateStr)
      days.push({
        date: dateStr,
        day: dayName,
        quizzesTaken: existing?.quizzesTaken ?? 0,
        questionsAnswered: existing?.questionsAnswered ?? 0,
        avgScore: Math.round(existing?.avgScore ?? 0),
        totalTimeMs: existing?.totalTimeMs ?? 0
      })
    }

    res.json(days)
  } catch (err) {
    console.error('Weekly activity error:', err)
    res.status(500).json({ error: 'Failed to load weekly activity' })
  }
})

// GET /api/analytics/xp-history
// Returns XP earned over the last 30 days grouped by day
router.get('/xp-history', requireAuth, async (req, res) => {
  try {
    const userId = req.user._id
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const xpHistory = await XPLog.aggregate([
      { $match: { user_id: userId, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          totalXP: { $sum: '$amount' },
          sources: { $push: '$source' }
        }
      },
      { $sort: { _id: 1 } }
    ])

    res.json(xpHistory)
  } catch (err) {
    console.error('XP history error:', err)
    res.status(500).json({ error: 'Failed to load XP history' })
  }
})

export default router
