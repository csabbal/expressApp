import { REVIEW_LIMITS, ReviewInput } from '../types/Review'
import { BadRequestError } from './error/Error'
import { parseBody, parseNumber, parseText } from './input'

/**
 * parseReviewInput validates the body of a new review. The movie comes from the path and the author
 * from the token, so neither is read from the body.
 * @param {unknown} body
 * @returns {ReviewInput}
 */
export function parseReviewInput(body: unknown): ReviewInput {
    const raw = parseBody(body)
    const rating = parseNumber(raw.rating, 'rating', REVIEW_LIMITS.rating)
    if (!Number.isInteger(rating)) throw new BadRequestError('rating must be a whole number')
    return { rating, text: parseText(raw.text, 'text', REVIEW_LIMITS.text) }
}
