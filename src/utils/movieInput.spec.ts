import { expect } from 'chai'
import { BadRequestError } from './error/Error'
import { parseMovieInput, parseMovieListParams } from './movieInput'

describe('movieInput', () => {
    const valid = {
        title: 'Inception', description: 'A thief.', releaseDate: '2010-07-16', rating: 8.8,
        genre: 'Science Fiction', duration: '148 min', director: 'Christopher Nolan'
    }

    it('should ignore the fields that belong to the server, and unknown ones', () => {
        expect(parseMovieInput({ ...valid, id: 'x', image: 'x', timesWatched: 99, other: 1 })).to.deep.equal(valid)
    })

    for (const field of Object.keys(valid)) {
        it(`should reject a body without ${field}, naming it`, () => {
            expect(() => parseMovieInput({ ...valid, [field]: undefined })).to.throw(BadRequestError, field)
        })
    }

    it('should sort the list only by a public field', () => {
        expect(parseMovieListParams({ sort: '{"field":"rating"}' }).sort)
            .to.deep.equal({ field: 'rating', direction: 'asc' })
        expect(() => parseMovieListParams({ sort: '{"field":"_id"}' })).to.throw(BadRequestError)
    })
})
