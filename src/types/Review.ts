import { IEntity } from './repositories'

export interface ReviewEntity extends IEntity {
    movieId: string
    /** the author, always taken from the token */
    userId: string
    rating: number
    text: string
    createdAt: Date
}

/** What a client may write */
export type ReviewInput = Pick<ReviewEntity, 'rating' | 'text'>

export const REVIEW_LIMITS = { text: 2000, rating: { min: 1, max: 5 } }
