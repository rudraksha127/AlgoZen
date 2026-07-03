import mongoose from 'mongoose'

const wrongAnswerSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  question_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  subject: { type: String, required: true },
  topic: { type: String, required: true },
  
  times_wrong: { type: Number, default: 1 },
  times_correct_streak: { type: Number, default: 0 },
  archived: { type: Boolean, default: false }
}, { timestamps: true })

// A user should have only one active record per question in the vault
wrongAnswerSchema.index({ user_id: 1, question_id: 1 }, { unique: true })
wrongAnswerSchema.index({ user_id: 1, archived: 1 })

export default mongoose.model('WrongAnswer', wrongAnswerSchema)
