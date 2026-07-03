import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import WrongAnswer from '../models/WrongAnswer.js'
import Question from '../models/Question.js'

const router = express.Router()

// GET /api/mistakes — get all wrong answers for the user
router.get('/', requireAuth, async (req, res) => {
  try {
    const mistakes = await WrongAnswer.find({ user_id: req.user._id })
      .sort({ last_attempted: -1 })
      .limit(100)

    // Populate question details
    const questionIds = mistakes.map(m => m.question_id)
    const questions = await Question.find({ _id: { $in: questionIds } })
    const qMap = {}
    questions.forEach(q => { qMap[q._id.toString()] = q })

    const enriched = mistakes.map(m => {
      const q = qMap[m.question_id.toString()]
      return {
        _id: m._id,
        question: q ? {
          _id: q._id,
          question: q.question,
          options: q.options,
          correct_idx: q.correct_idx,
          explanation: q.explanation,
          subject: q.subject,
          topic: q.topic
        } : null,
        wrong_count: m.wrong_count,
        last_attempted: m.last_attempted,
        mastered: m.mastered
      }
    }).filter(m => m.question !== null)

    res.json(enriched)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch mistakes' })
  }
})

// POST /api/mistakes/:id/master — mark a mistake as mastered
router.post('/:id/master', requireAuth, async (req, res) => {
  try {
    const mistake = await WrongAnswer.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      { mastered: true },
      { new: true }
    )
    if (!mistake) return res.status(404).json({ error: 'Not found' })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to update' })
  }
})

// DELETE /api/mistakes/:id — remove a mistake from vault
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    await WrongAnswer.findOneAndDelete({ _id: req.params.id, user_id: req.user._id })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' })
  }
})

// GET /api/mistakes/stats — summary stats
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const total = await WrongAnswer.countDocuments({ user_id: req.user._id })
    const mastered = await WrongAnswer.countDocuments({ user_id: req.user._id, mastered: true })
    const bySubject = await WrongAnswer.aggregate([
      { $match: { user_id: req.user._id } },
      { $lookup: { from: 'questions', localField: 'question_id', foreignField: '_id', as: 'q' } },
      { $unwind: '$q' },
      { $group: { _id: '$q.subject', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ])
    res.json({ total, mastered, pending: total - mastered, bySubject })
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats' })
  }
})

export default router
