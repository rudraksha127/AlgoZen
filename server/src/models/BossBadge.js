import mongoose from 'mongoose'

const bossBadgeSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  chapter: { type: String, required: true },
}, { timestamps: true })

// Ensure a user can only earn one badge per chapter
bossBadgeSchema.index({ user_id: 1, chapter: 1 }, { unique: true })

export default mongoose.model('BossBadge', bossBadgeSchema)
