import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import BossSession from '../models/BossSession.js'
import BossBadge from '../models/BossBadge.js'
import Question from '../models/Question.js'

const router = express.Router()

// Boss definitions — each boss is a themed challenge
const BOSSES = [
  { id: 'sorting-sensei', name: 'Sorting Sensei', hp: 100, subject: 'Data Structures & Algorithms', topic: 'Sorting', difficulty: 'medium', questionCount: 5, xpReward: 150, badge: '🥋' },
  { id: 'os-overlord', name: 'OS Overlord', hp: 120, subject: 'Operating Systems', difficulty: 'hard', questionCount: 6, xpReward: 200, badge: '👾' },
  { id: 'db-dragon', name: 'Database Dragon', hp: 80, subject: 'Database Management Systems', difficulty: 'medium', questionCount: 5, xpReward: 150, badge: '🐉' },
  { id: 'network-ninja', name: 'Network Ninja', hp: 100, subject: 'Computer Networks', difficulty: 'hard', questionCount: 5, xpReward: 180, badge: '🥷' },
  { id: 'oop-oracle', name: 'OOP Oracle', hp: 90, subject: 'OOPs', difficulty: 'medium', questionCount: 5, xpReward: 140, badge: '🔮' },
]

// GET /api/boss/list — all bosses + user's badges
router.get('/list', requireAuth, async (req, res) => {
  try {
    const badges = await BossBadge.find({ user_id: req.user._id })
    const badgeMap = {}
    badges.forEach(b => { badgeMap[b.boss_id] = b })

    const result = BOSSES.map(boss => ({
      ...boss,
      defeated: !!badgeMap[boss.id],
      badge_earned: badgeMap[boss.id] || null
    }))

    res.json(result)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch bosses' })
  }
})

// POST /api/boss/start — begin a boss fight
router.post('/start', requireAuth, async (req, res) => {
  try {
    const { boss_id } = req.body
    const boss = BOSSES.find(b => b.id === boss_id)
    if (!boss) return res.status(404).json({ error: 'Boss not found' })

    // Fetch random questions for this boss
    const query = { subject: boss.subject, difficulty: boss.difficulty }
    if (boss.topic) query.topic = boss.topic

    const questions = await Question.aggregate([
      { $match: query },
      { $sample: { size: boss.questionCount } }
    ])

    if (questions.length === 0) {
      return res.status(404).json({ error: 'No questions available for this boss' })
    }

    // Create session
    const session = await BossSession.create({
      user_id: req.user._id,
      boss_id,
      boss_hp: boss.hp,
      player_lives: 3,
      questions: questions.map(q => q._id),
      status: 'in_progress'
    })

    // Return session with question data (without correct answers)
    const safeQuestions = questions.map(q => ({
      _id: q._id,
      question: q.question,
      options: q.options,
      subject: q.subject,
      topic: q.topic
    }))

    res.json({
      session_id: session._id,
      boss: { id: boss.id, name: boss.name, hp: boss.hp, badge: boss.badge },
      player_lives: 3,
      questions: safeQuestions
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to start boss fight' })
  }
})

// POST /api/boss/:sessionId/answer — answer a question in the fight
router.post('/:sessionId/answer', requireAuth, async (req, res) => {
  try {
    const { question_id, selected_idx } = req.body
    const session = await BossSession.findById(req.params.sessionId)

    if (!session || session.user_id.toString() !== req.user._id.toString()) {
      return res.status(404).json({ error: 'Session not found' })
    }
    if (session.status !== 'in_progress') {
      return res.status(400).json({ error: 'Session already ended' })
    }

    // Look up correct answer
    const question = await Question.findById(question_id)
    if (!question) return res.status(404).json({ error: 'Question not found' })

    const isCorrect = selected_idx === question.correct_idx
    const boss = BOSSES.find(b => b.id === session.boss_id)
    const damagePerHit = Math.ceil(boss.hp / boss.questionCount)

    if (isCorrect) {
      session.boss_hp = Math.max(0, session.boss_hp - damagePerHit)
      session.score += 1
    } else {
      session.player_lives -= 1
    }

    // Check end conditions
    if (session.boss_hp <= 0) {
      session.status = 'victory'
      // Award badge
      await BossBadge.findOneAndUpdate(
        { user_id: req.user._id, boss_id: session.boss_id },
        { boss_name: boss.name, badge_emoji: boss.badge, xp_earned: boss.xpReward },
        { upsert: true, new: true }
      )
    } else if (session.player_lives <= 0) {
      session.status = 'defeat'
    }

    await session.save()

    res.json({
      is_correct: isCorrect,
      correct_idx: question.correct_idx,
      explanation: question.explanation,
      boss_hp: session.boss_hp,
      player_lives: session.player_lives,
      status: session.status,
      damage_dealt: isCorrect ? damagePerHit : 0,
      xp_earned: session.status === 'victory' ? boss.xpReward : 0
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to process answer' })
  }
})

export default router
