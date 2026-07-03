import mongoose from 'mongoose'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import Question from '../models/Question.js'

// Import all question banks
import { dsaQuestions } from '../../../client/src/data/questions/engineering/dsa.js'
import { osQuestions } from '../../../client/src/data/questions/engineering/operating-systems.js'
import { dbmsQuestions } from '../../../client/src/data/questions/engineering/dbms.js'
import { cnQuestions } from '../../../client/src/data/questions/engineering/computer-networks.js'
import { oopsQuestions } from '../../../client/src/data/questions/engineering/oops.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
dotenv.config({ path: path.join(__dirname, '../../.env') })

const allQuestions = [
  ...dsaQuestions,
  ...osQuestions,
  ...dbmsQuestions,
  ...cnQuestions,
  ...oopsQuestions
]

async function seedQuestions() {
  try {
    const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/algozen'
    console.log(`Connecting to database... (${MONGO_URI})`)
    
    await mongoose.connect(MONGO_URI)
    console.log('Connected successfully.')

    console.log(`Preparing to seed ${allQuestions.length} questions...`)
    
    let inserted = 0
    let skipped = 0

    // Upsert questions based on the question string to avoid duplicates
    for (const q of allQuestions) {
      // Find if question already exists
      const existing = await Question.findOne({ question: q.question })
      
      if (!existing) {
        await Question.create(q)
        inserted++
      } else {
        // Optionally update it
        await Question.updateOne({ _id: existing._id }, { $set: q })
        skipped++
      }
    }

    console.log('--- SEED COMPLETE ---')
    console.log(`Inserted new questions: ${inserted}`)
    console.log(`Updated existing questions: ${skipped}`)
    console.log(`Total questions in bank: ${inserted + skipped}`)
    
    process.exit(0)
  } catch (error) {
    console.error('Error seeding questions:', error)
    process.exit(1)
  }
}

seedQuestions()
