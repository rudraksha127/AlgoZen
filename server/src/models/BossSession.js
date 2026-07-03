import mongoose from 'mongoose'

const bossSessionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  chapter: { type: String, required: true },
  subject: { type: String },
  lives_remaining: { type: Number, default: 3 },
  boss_hp_remaining: { type: Number, default: 100 },
  result: { type: String, enum: ['win', 'loss'] },
  xp_earned: { type: Number, default: 0 }
}, { timestamps: true })

export default mongoose.model('BossSession', bossSessionSchema)
