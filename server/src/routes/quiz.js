import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import Question from '../models/Question.js'
import QuizSession from '../models/QuizSession.js'
import WrongAnswer from '../models/WrongAnswer.js'
import XPLog from '../models/XPLog.js'
import User from '../models/User.js'

const router = express.Router()

// POST /api/quiz/generate
// Generate a new quiz session
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { subject, topic, difficulty = 'mixed', count = 10 } = req.body
    
    // Build query
    const query = {}
    if (subject) query.subject = subject
    if (topic) query.topic = topic
    if (difficulty !== 'mixed') query.difficulty = difficulty
    
    // Aggregate to get random questions
    const questions = await Question.aggregate([
      { $match: query },
      { $sample: { size: parseInt(count) } }
    ])

    if (questions.length === 0) {
      return res.status(404).json({ error: 'No questions found for the given criteria' })
    }

    // Create session
    const session = await QuizSession.create({
      user_id: req.user._id,
      subject: subject || 'Any',
      topic: topic || 'Any',
      difficulty,
      questions: questions.map(q => q._id)
    })

    res.json({
      session_id: session._id,
      questions: questions.map(q => ({
        _id: q._id,
        question: q.question,
        options: q.options,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty
      }))
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to generate quiz' })
  }
})

// POST /api/quiz/:sessionId/submit
// Submit quiz answers
router.post('/:sessionId/submit', requireAuth, async (req, res) => {
  try {
    const { sessionId } = req.params
    const { answers, time_taken_ms } = req.body // answers: [{ question_id, selected_idx }]

    const session = await QuizSession.findOne({ _id: sessionId, user_id: req.user._id })
    if (!session) return res.status(404).json({ error: 'Quiz session not found' })
    if (session.status === 'completed') return res.status(400).json({ error: 'Quiz already submitted' })

    // Grade answers
    let correctCount = 0
    const processedAnswers = []
    const wrongAnswerInserts = []

    for (const ans of answers) {
      const q = await Question.findById(ans.question_id)
      if (!q) continue

      const isCorrect = q.correct_idx === ans.selected_idx
      if (isCorrect) correctCount++
      else {
        // Track for mistake vault
        wrongAnswerInserts.push({
          user_id: req.user._id,
          question_id: q._id,
          subject: q.subject,
          topic: q.topic
        })
      }

      processedAnswers.push({
        question_id: q._id,
        selected_idx: ans.selected_idx,
        is_correct: isCorrect,
        time_taken_ms: ans.time_taken_ms || 0
      })
    }

    // Process mistake vault (upsert)
    for (const wrong of wrongAnswerInserts) {
      await WrongAnswer.findOneAndUpdate(
        { user_id: wrong.user_id, question_id: wrong.question_id },
        { 
          $set: { subject: wrong.subject, topic: wrong.topic, archived: false },
          $inc: { times_wrong: 1 },
          $set: { times_correct_streak: 0 }
        },
        { upsert: true, new: true }
      )
    }

    // Also update correct streaks in vault for questions they got right this time
    for (const ans of processedAnswers) {
      if (ans.is_correct) {
        const vaultEntry = await WrongAnswer.findOne({ user_id: req.user._id, question_id: ans.question_id })
        if (vaultEntry) {
          vaultEntry.times_correct_streak += 1
          if (vaultEntry.times_correct_streak >= 3) {
            vaultEntry.archived = true // Mastered!
          }
          await vaultEntry.save()
        }
      }
    }

    const score = Math.round((correctCount / session.questions.length) * 100)
    
    // XP Calculation (e.g. 10 XP per correct answer)
    const xpEarned = correctCount * 10

    // Update Session
    session.answers = processedAnswers
    session.score = score
    session.xp_earned = xpEarned
    session.total_time_ms = time_taken_ms || 0
    session.status = 'completed'
    session.completed_at = new Date()
    await session.save()

    // Log XP and update user
    if (xpEarned > 0) {
      await XPLog.create({
        user_id: req.user._id,
        amount: xpEarned,
        source: 'quiz',
        metadata: { session_id: session._id, subject: session.subject }
      })
      
      const user = await User.findById(req.user._id)
      user.xp = (user.xp || 0) + xpEarned
      // basic level up logic (1000 xp per level)
      user.level = Math.floor(user.xp / 1000) + 1
      await user.save()
    }

    res.json({
      session_id: session._id,
      score,
      xp_earned: xpEarned,
      correct_count: correctCount,
      total_questions: session.questions.length,
      answers: processedAnswers // contains which were correct
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to submit quiz' })
  }
})

// GET /api/quiz/history
// Get user's quiz history
router.get('/history', requireAuth, async (req, res) => {
  try {
    const history = await QuizSession.find({ user_id: req.user._id, status: 'completed' })
      .sort({ completed_at: -1 })
      .limit(20)
    res.json(history)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch history' })
  }
})

// GET /api/quiz/:sessionId/results
// Get detailed results (including explanations) for a completed quiz
router.get('/:sessionId/results', requireAuth, async (req, res) => {
  try {
    const session = await QuizSession.findOne({ _id: req.params.sessionId, user_id: req.user._id })
      .populate('questions')
    
    if (!session) return res.status(404).json({ error: 'Quiz session not found' })
    if (session.status !== 'completed') return res.status(400).json({ error: 'Quiz not completed yet' })

    res.json({
      score: session.score,
      xp_earned: session.xp_earned,
      total_time_ms: session.total_time_ms,
      questions: session.questions.map(q => {
        const userAns = session.answers.find(a => a.question_id.toString() === q._id.toString())
        return {
          _id: q._id,
          question: q.question,
          options: q.options,
          correct_idx: q.correct_idx,
          explanation: q.explanation,
          user_selected_idx: userAns ? userAns.selected_idx : null,
          is_correct: userAns ? userAns.is_correct : false
        }
      })
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch results' })
  }
})

export default router
