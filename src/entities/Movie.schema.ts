import mongoose from 'mongoose'
import { MovieEntity } from '../types/Movie'
import { getConnection } from '../providers/data'

const MovieSchema = new mongoose.Schema({
  id: {
    required: true,
    type: String
  },
  title: {
    required: true,
    type: String
  },
  description: {
    required: true,
    type: String
  },
  // the id of the file in the DMS. Not required: null means that the movie has no image
  image: {
    type: String,
    default: null
  },
  releaseDate: {
    required: true,
    type: String
  },
  rating: {
    required: true,
    type: Number
  },
  genre: {
    required: true,
    type: String
  },
  duration: {
    required: true,
    type: String
  },
  director: {
    required: true,
    type: String
  },
  timesWatched: {
    type: Number,
    default: 0
  }
})

MovieSchema.index({ id: 1 }, { unique: true })

export const MovieModel = getConnection('movie').model<MovieEntity>('Movie', MovieSchema)
