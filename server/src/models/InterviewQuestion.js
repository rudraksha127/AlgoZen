import mongoose from 'mongoose'

const interviewQuestionSchema = new mongoose.Schema({
  category: { 
    type: String, 
    enum: ['dsa', 'cs_fundamentals', 'system_design', 'hr_behavioral', 'aptitude_interview'],
    required: true
  },
  question: { type: String, required: true },
  ideal_answer: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
  topic: { type: String },
  tags: [{ type: String }]
}, { timestamps: true })

export default mongoose.model('InterviewQuestion', interviewQuestionSchema)
