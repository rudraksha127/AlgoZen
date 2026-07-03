import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import StudyPlan from '../models/StudyPlan.js'
import User from '../models/User.js'
import { createAiChatCompletion, extractJsonObject } from '../services/aiProvider.js'

const router = express.Router()

// GET /api/study-plan
// Fetch user's current study plan
router.get('/', requireAuth, async (req, res) => {
  try {
    const plan = await StudyPlan.findOne({ user_id: req.user._id })
    res.json(plan || null)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch study plan' })
  }
})

// POST /api/study-plan/generate
// Generate a new study plan using AI
router.post('/generate', requireAuth, async (req, res) => {
  try {
    const { exam, exam_date, hours_per_day, subjects } = req.body

    if (!exam || !subjects || subjects.length === 0) {
      return res.status(400).json({ error: 'Exam and at least one subject are required' })
    }

    // Prepare prompt for AI
    const systemPrompt = `You are an expert academic planner. Create a highly structured study plan in JSON format.
The user is preparing for the ${exam} exam.
Target date: ${exam_date || 'Unknown (assume 3 months)'}.
Study hours per day: ${hours_per_day}.
Subjects to cover: ${subjects.join(', ')}.

Respond ONLY with a valid JSON object matching this structure exactly (no markdown formatting, just JSON):
{
  "total_weeks": 12,
  "weekly_plan": [
    {
      "week_number": 1,
      "focus_areas": ["Subject 1: Topic A", "Subject 2: Topic B"],
      "goals": ["Understand basic concepts", "Solve 20 practice questions"]
    }
  ],
  "milestones": [
    { "month": 1, "goal": "Complete foundation for all subjects" }
  ]
}
Ensure the plan is realistic given the hours per day.`

    // Call AI Provider
    const { completion } = await createAiChatCompletion({
      messages: [{ role: 'system', content: systemPrompt }],
      maxTokens: 2500,
      temperature: 0.2
    })

    const rawContent = completion.choices[0].message.content
    const planData = extractJsonObject(rawContent)

    // Save or update in DB
    const plan = await StudyPlan.findOneAndUpdate(
      { user_id: req.user._id },
      {
        exam,
        exam_date: exam_date ? new Date(exam_date) : null,
        hours_per_day,
        subjects,
        plan_data: planData
      },
      { upsert: true, new: true }
    )

    // Update User preferences
    await User.findByIdAndUpdate(req.user._id, {
      'studyPreferences.exam': exam,
      'studyPreferences.hours_per_day': hours_per_day,
      'studyPreferences.subjects': subjects
    })

    res.json(plan)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to generate study plan' })
  }
})

// DELETE /api/study-plan
// Delete the current plan
router.delete('/', requireAuth, async (req, res) => {
  try {
    await StudyPlan.findOneAndDelete({ user_id: req.user._id })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete plan' })
  }
})

export default router
