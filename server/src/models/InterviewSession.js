import mongoose from 'mongoose'

const interviewSessionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mode: { type: String, required: true },
  transcript: [{
    role: { type: String, enum: ['system', 'user', 'assistant'] },
    content: { type: String }
  }],
  overall_score: { type: Number },
  feedback: { type: String }
}, { timestamps: true })

export default mongoose.model('InterviewSession', interviewSessionSchema)
