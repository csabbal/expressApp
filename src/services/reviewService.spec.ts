import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { ReviewService } from './reviewService'
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/error/Error'

describe('ReviewService', () => {
    let sandbox: SinonSandbox
    let reviewRepository: Record<string, SinonStub>
    let movieService: { getById: SinonStub }
    let reviewService: ReviewService

    const view = {
        id: 'review-1', movieId: 'movie-1', userId: 'author', rating: 4, text: 'Good', createdAt: new Date()
    }
    const stored = { ...view, _id: 'internal', __v: 0 }
    const input = { rating: 4, text: 'Good' }

    const rejection = (promise: Promise<unknown>) => promise.then(() => null, e => e)

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        reviewRepository = {
            findWithParams: sandbox.stub().resolves([stored]),
            count: sandbox.stub().resolves(7),
            findOne: sandbox.stub().resolves(stored),
            create: sandbox.stub().callsFake(async data => ({ ...data, _id: 'internal' })),
            deleteOne: sandbox.stub().resolves(stored)
        }
        movieService = { getById: sandbox.stub().resolves({ id: 'movie-1' }) }
        reviewService = new ReviewService(reviewRepository as any, movieService as any)
    })

    afterEach(() => {
        sandbox.restore()
    })

    it('getAll should return one page of the reviews of the movie, the newest first', async () => {
        expect(await reviewService.getAll('movie-1', { limit: 1 })).to.deep.equal({ items: [view], totalCount: 7 })
        const [options, scope] = reviewRepository.findWithParams.args[0]
        expect(options.sort[0]).to.deep.equal({ field: 'createdAt', direction: 'desc' })
        expect(scope).to.deep.equal({ movieId: 'movie-1' })
        expect(reviewRepository.count.calledOnceWith({ movieId: 'movie-1' })).to.be.true
    })

    it('create should store the caller as the author', async () => {
        const { id, createdAt, ...review } = await reviewService.create('author', 'movie-1', input)
        expect(id).to.be.a('string').and.not.empty
        expect(createdAt).to.be.instanceOf(Date)
        expect(review).to.deep.equal({ ...input, movieId: 'movie-1', userId: 'author' })
    })

    it('create should answer 409 when the unique index refuses the review', async () => {
        reviewRepository.create.rejects(Object.assign(new Error('E11000'), { code: 11000 }))
        expect(await rejection(reviewService.create('author', 'movie-1', input))).to.be.instanceOf(ConflictError)
    })

    it('create should pass on any other error', async () => {
        const error = new Error('connection lost')
        reviewRepository.create.rejects(error)
        expect(await rejection(reviewService.create('author', 'movie-1', input))).to.equal(error)
    })

    it('getAll and create should answer 404 when the movie does not exist', async () => {
        movieService.getById.rejects(new NotFoundError('movie not found'))
        expect(await rejection(reviewService.getAll('gone', {}))).to.be.instanceOf(NotFoundError)
        expect(await rejection(reviewService.create('author', 'gone', input))).to.be.instanceOf(NotFoundError)
        expect(reviewRepository.create.called).to.be.false
    })

    it('delete should remove the review for its author', async () => {
        expect(await reviewService.delete('author', 'movie-1', 'review-1')).to.deep.equal(view)
        expect(reviewRepository.deleteOne.calledOnceWith({ id: 'review-1' })).to.be.true
    })

    it('delete should answer 403 to anybody else', async () => {
        expect(await rejection(reviewService.delete('other', 'movie-1', 'review-1'))).to.be.instanceOf(ForbiddenError)
        expect(reviewRepository.deleteOne.called).to.be.false
    })

    it('delete should answer 404 when the movie has no such review', async () => {
        reviewRepository.findOne.resolves(null)
        expect(await rejection(reviewService.delete('author', 'movie-2', 'review-1'))).to.be.instanceOf(NotFoundError)
        expect(reviewRepository.findOne.calledOnceWith({ id: 'review-1', movieId: 'movie-2' })).to.be.true
    })
})
