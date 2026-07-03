import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import InterviewQuestion from '../models/InterviewQuestion.js'
import InterviewSession from '../models/InterviewSession.js'
import { createAiChatCompletion, extractJsonObject } from '../services/aiProvider.js'

const router = express.Router()

// POST /api/interview/generate — AI generates interview questions
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { topic, difficulty, count } = req.body

    const systemPrompt = `You are a senior technical interviewer at a top tech company.
Generate ${count || 3} interview-style questions on "${topic || 'Data Structures & Algorithms'}".
Difficulty: ${difficulty || 'medium'}.

Return ONLY a JSON array with this structure (no markdown, just valid JSON):
[
  {
    "question": "Explain the time complexity of quicksort and when it degrades to O(n^2).",
    "ideal_answer_points": ["Average O(n log n)", "Worst case O(n^2) with sorted input", "Pivot selection matters"],
    "follow_up": "How would you mitigate the worst case?",
    "category": "DSA",
    "difficulty": "medium"
  }
]`

    const { completion } = await createAiChatCompletion({
      messages: [{ role: 'system', content: systemPrompt }],
      maxTokens: 2000,
      temperature: 0.3
    })

    const rawContent = completion.choices[0].message.content
    // Try to parse as array
    let questions
    try {
      questions = JSON.parse(rawContent)
    } catch {
      // Try extracting from markdown code blocks
      const match = rawContent.match(/\[[\s\S]*\]/)
      questions = match ? JSON.parse(match[0]) : []
    }

    // Create session
    const session = await InterviewSession.create({
      user_id: req.user._id,
      topic: topic || 'General',
      difficulty: difficulty || 'medium',
      questions: questions.map((q, i) => ({
        question: q.question,
        ideal_answer_points: q.ideal_answer_points,
        follow_up: q.follow_up,
        category: q.category || topic,
        order: i
      }))
    })

    res.json(session)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to generate interview questions' })
  }
})

// POST /api/interview/:sessionId/answer — submit answer for AI grading
router.post('/:sessionId/answer', requireAuth, async (req, res) => {
  try {
    const { question_index, user_answer } = req.body
    const session = await InterviewSession.findById(req.params.sessionId)

    if (!session || session.user_id.toString() !== req.user._id.toString()) {
      return res.status(404).json({ error: 'Session not found' })
    }

    const question = session.questions[question_index]
    if (!question) return res.status(400).json({ error: 'Invalid question index' })

    // AI grading
    const gradingPrompt = `You are grading a technical interview answer.

Question: "${question.question}"
Ideal answer should cover: ${question.ideal_answer_points.join(', ')}

Candidate's answer: "${user_answer}"

Grade this answer and return ONLY a JSON object (no markdown):
{
  "score": 7,
  "max_score": 10,
  "feedback": "Good explanation of the basic concept. You missed mentioning...",
  "strengths": ["Clear explanation of X"],
  "improvements": ["Should mention Y", "Could elaborate on Z"]
}`

    const { completion } = await createAiChatCompletion({
      messages: [{ role: 'system', content: gradingPrompt }],
      maxTokens: 800,
      temperature: 0.2
    })

    const grading = extractJsonObject(completion.choices[0].message.content)

    // Update session
    session.questions[question_index].user_answer = user_answer
    session.questions[question_index].ai_feedback = grading
    await session.save()

    res.json({
      grading,
      follow_up: question.follow_up
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to grade answer' })
  }
})

// GET /api/interview/history — past sessions
router.get('/history', requireAuth, async (req, res) => {
  try {
    const sessions = await InterviewSession.find({ user_id: req.user._id })
      .sort({ created_at: -1 })
      .limit(20)
    res.json(sessions)
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' })
  }
})

export default router
