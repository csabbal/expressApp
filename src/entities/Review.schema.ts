import mongoose from 'mongoose'
import { ReviewEntity } from '../types/Review'
import { getConnection } from '../providers/data'

const ReviewSchema = new mongoose.Schema({
  id: {
    required: true,
    type: String
  },
  movieId: {
    required: true,
    type: String
  },
  userId: {
    required: true,
    type: String
  },
  rating: {
    required: true,
    type: Number
  },
  text: {
    required: true,
    type: String
  },
  createdAt: {
    required: true,
    type: Date
  }
})

ReviewSchema.index({ id: 1 }, { unique: true })
// one review per user and movie; also settles two reviews sent at the same time
ReviewSchema.index({ movieId: 1, userId: 1 }, { unique: true })
// the list query: the reviews of a movie, the newest first
ReviewSchema.index({ movieId: 1, createdAt: -1 })

export const ReviewModel = getConnection('movie').model<ReviewEntity>('Review', ReviewSchema)
