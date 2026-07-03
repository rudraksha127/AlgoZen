import mongoose from 'mongoose'

const xpLogSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  source: { type: String, required: true }, // e.g. 'quiz', 'boss', 'interview'
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true })

export default mongoose.model('XPLog', xpLogSchema)
