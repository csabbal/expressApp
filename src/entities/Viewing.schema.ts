import mongoose from 'mongoose'
import { ViewingEntity } from '../types/Viewing'
import { getConnection } from '../providers/data'

const ViewingSchema = new mongoose.Schema({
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
  startedAt: {
    required: true,
    type: Date
  },
  // not required: null means that the viewing is still open
  endedAt: {
    type: Date,
    default: null
  }
})

ViewingSchema.index({ id: 1 }, { unique: true })
// one open viewing per user and movie, any number of ended ones; also settles two starts at the same time
ViewingSchema.index({ userId: 1, movieId: 1 }, { unique: true, partialFilterExpression: { endedAt: null } })
// the list query: the viewings of a user, the newest first
ViewingSchema.index({ userId: 1, startedAt: -1 })

export const ViewingModel = getConnection('movie').model<ViewingEntity>('Viewing', ViewingSchema)
