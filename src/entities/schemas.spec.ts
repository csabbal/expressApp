import { expect } from 'chai'
import { ReviewModel } from './Review.schema'
import { ViewingModel } from './Viewing.schema'

// the services rely on these two indexes when two requests arrive at the same moment
describe('unique indexes', () => {
    it('should allow one review per user and movie', () => {
        expect(ReviewModel.schema.indexes()).to.deep.include([{ movieId: 1, userId: 1 }, { unique: true }])
    })

    it('should allow one open viewing per user and movie', () => {
        expect(ViewingModel.schema.indexes()).to.deep.include([
            { userId: 1, movieId: 1 }, { unique: true, partialFilterExpression: { endedAt: null } }
        ])
    })
})
