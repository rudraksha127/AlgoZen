import mongoose from 'mongoose'

const studyPlanSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  exam: { type: String, required: true },
  exam_date: { type: Date },
  hours_per_day: { type: Number, default: 2 },
  subjects: [{ type: String }],
  
  plan_data: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    description: 'JSON structure containing weekly_plan, today, milestones, and total_weeks'
  }
}, { timestamps: true })

export default mongoose.model('StudyPlan', studyPlanSchema)
