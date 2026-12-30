import { expect } from 'chai'
import { BadRequestError } from './error/Error'
import { parseReviewInput } from './reviewInput'

describe('reviewInput', () => {
    it('should ignore the movie and the author in the body', () => {
        expect(parseReviewInput({ rating: 5, text: ' Good ', movieId: 'x', userId: 'x' }))
            .to.deep.equal({ rating: 5, text: 'Good' })
    })

    for (const rating of [0, 6, 4.5, '4', undefined]) {
        it(`should reject the rating ${rating} (${typeof rating})`, () => {
            expect(() => parseReviewInput({ rating, text: 'Good' })).to.throw(BadRequestError, 'rating')
        })
    }

    it('should reject a missing text', () => {
        expect(() => parseReviewInput({ rating: 4 })).to.throw(BadRequestError, 'text')
    })
})
