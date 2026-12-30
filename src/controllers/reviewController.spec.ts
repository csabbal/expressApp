import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { ReviewController } from './reviewController'
import { BadRequestError } from '../utils/error/Error'

describe('ReviewController', () => {
    let sandbox: SinonSandbox
    let reviewService: Record<string, SinonStub>
    let controller: ReviewController
    let res: { status: SinonStub, json: SinonStub, type: SinonStub }
    let next: SinonStub

    const answer = { id: 'answer' }
    const request = (parts: object) => ({
        user: { id: 'user-1', permissions: [] }, headers: { authorization: 'Bearer t' },
        params: {}, query: {}, body: {}, ...parts
    }) as any

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        reviewService = {}
        for (const method of ['getAll', 'create', 'delete']) {
            reviewService[method] = sandbox.stub().resolves(answer)
        }
        controller = new ReviewController(reviewService as any)
        res = { status: sandbox.stub().returnsThis(), json: sandbox.stub(), type: sandbox.stub() }
        next = sandbox.stub()
    })

    afterEach(() => {
        sandbox.restore()
    })

    it('getAll should pass on the movie and the paging', async () => {
        const req = request({ params: { movieId: 'movie-1' }, query: { limit: '5', offset: '0' } })
        await controller.getAll(req, res as any, next)
        expect(reviewService.getAll.args).to.deep.equal([['movie-1', { limit: 5, offset: 0 }]])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('create should answer 201, with the author taken from the token', async () => {
        await controller.create(request({
            params: { movieId: 'movie-1' }, body: { rating: 4, text: 'Good', userId: 'other' }
        }), res as any, next)
        expect(reviewService.create.args).to.deep.equal([['user-1', 'movie-1', { rating: 4, text: 'Good' }]])
        expect(res.status.calledOnceWith(201)).to.be.true
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('create should refuse a wrong body', async () => {
        await controller.create(request({ params: { movieId: 'movie-1' }, body: { rating: 9 } }), res as any, next)
        expect(next.args[0][0]).to.be.instanceOf(BadRequestError)
        expect(reviewService.create.called).to.be.false
    })

    it('delete should pass on the caller, the movie and the review', async () => {
        await controller.delete(request({ params: { movieId: 'movie-1', reviewId: 'review-1' } }), res as any, next)
        expect(reviewService.delete.args).to.deep.equal([['user-1', 'movie-1', 'review-1']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('should pass the error of the service to next', async () => {
        const error = new Error('database is gone')
        reviewService.getAll.rejects(error)
        const req = request({ params: { movieId: 'movie-1' }, query: { limit: '5', offset: '0' } })
        await controller.getAll(req, res as any, next)
        expect(next.calledOnceWith(error)).to.be.true
        expect(res.json.called).to.be.false
    })
})
