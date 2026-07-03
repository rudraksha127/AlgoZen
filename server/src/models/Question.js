import mongoose from 'mongoose'

const questionSchema = new mongoose.Schema({
  subject: { type: String, required: true },
  topic: { type: String, required: true },
  subtopic: { type: String },
  question: { type: String, required: true },
  options: [{ type: String, required: true }],
  correct_idx: { type: Number, required: true, min: 0, max: 3 },
  explanation: { type: String, required: true },
  difficulty: { 
    type: String, 
    enum: ['easy', 'medium', 'hard'],
    required: true 
  },
  exam_tags: [{ type: String }],
  source: { 
    type: String, 
    enum: ['curated', 'ai-generated', 'community'],
    default: 'curated'
  },
  verified: { type: Boolean, default: false },
  
  // Phase 2 tagging
  question_format: {
    type: String,
    enum: ['practice', 'pyq', 'predicted'],
    default: 'practice'
  },
  engineering_subject: { type: String },
  topic_frequency_score: { type: Number, default: 0 }
}, { timestamps: true })

// Ensure options array always has exactly 4 items
questionSchema.pre('save', function(next) {
  if (this.options && this.options.length !== 4) {
    next(new Error('Question must have exactly 4 options'))
  } else {
    next()
  }
})

export default mongoose.model('Question', questionSchema)
