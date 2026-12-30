import { expect } from 'chai'
import { BadRequestError } from './error/Error'
import { parseViewingStart } from './viewingInput'

describe('viewingInput', () => {
    it('should read the id of the movie', () => {
        expect(parseViewingStart({ movieId: 'movie-1', userId: 'x' })).to.equal('movie-1')
    })

    for (const movieId of [undefined, '', { $ne: null }]) {
        it(`should reject the movieId ${JSON.stringify(movieId)}`, () => {
            expect(() => parseViewingStart({ movieId })).to.throw(BadRequestError, 'movieId')
        })
    }
})
