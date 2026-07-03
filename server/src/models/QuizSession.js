import mongoose from 'mongoose'

const quizSessionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // The filter criteria used to generate this quiz
  subject: { type: String, required: true },
  topic: { type: String, required: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard', 'mixed'], default: 'mixed' },
  
  // Quiz Content
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true }],
  
  // User's Performance
  answers: [{
    question_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    selected_idx: { type: Number, min: 0, max: 3 },
    is_correct: { type: Boolean },
    time_taken_ms: { type: Number }
  }],
  
  score: { type: Number, default: 0 },
  total_time_ms: { type: Number, default: 0 },
  xp_earned: { type: Number, default: 0 },
  
  status: { type: String, enum: ['in_progress', 'completed', 'abandoned'], default: 'in_progress' },
  completed_at: { type: Date }
}, { timestamps: true })

export default mongoose.model('QuizSession', quizSessionSchema)
