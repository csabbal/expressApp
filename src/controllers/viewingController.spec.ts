import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { ViewingController } from './viewingController'
import { BadRequestError } from '../utils/error/Error'

describe('ViewingController', () => {
    let sandbox: SinonSandbox
    let viewingService: Record<string, SinonStub>
    let controller: ViewingController
    let res: { status: SinonStub, json: SinonStub, type: SinonStub }
    let next: SinonStub

    const answer = { id: 'answer' }
    const request = (parts: object) => ({
        user: { id: 'user-1', permissions: [] }, headers: { authorization: 'Bearer t' },
        params: {}, query: {}, body: {}, ...parts
    }) as any

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        viewingService = {}
        for (const method of ['start', 'end', 'getAll', 'getById']) {
            viewingService[method] = sandbox.stub().resolves(answer)
        }
        controller = new ViewingController(viewingService as any)
        res = { status: sandbox.stub().returnsThis(), json: sandbox.stub(), type: sandbox.stub() }
        next = sandbox.stub()
    })

    afterEach(() => {
        sandbox.restore()
    })

    it('start should pass on the caller and the movie', async () => {
        await controller.start(request({ body: { movieId: 'movie-1', userId: 'other' } }), res as any, next)
        expect(viewingService.start.args).to.deep.equal([['user-1', 'movie-1']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('start should refuse a body without a movie', async () => {
        await controller.start(request({}), res as any, next)
        expect(next.args[0][0]).to.be.instanceOf(BadRequestError)
        expect(viewingService.start.called).to.be.false
    })

    it('end should pass on the caller and the viewing', async () => {
        await controller.end(request({ params: { id: 'viewing-1' } }), res as any, next)
        expect(viewingService.end.args).to.deep.equal([['user-1', 'viewing-1']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('getAll should ask only for the viewings of the caller', async () => {
        await controller.getAll(request({ query: { limit: '5', offset: '0' } }), res as any, next)
        expect(viewingService.getAll.args).to.deep.equal([['user-1', { limit: 5, offset: 0 }]])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('getById should ask only for a viewing of the caller', async () => {
        await controller.getById(request({ params: { id: 'viewing-1' } }), res as any, next)
        expect(viewingService.getById.args).to.deep.equal([['user-1', 'viewing-1']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('should pass the error of the service to next', async () => {
        const error = new Error('database is gone')
        viewingService.start.rejects(error)
        await controller.start(request({ body: { movieId: 'movie-1', userId: 'other' } }), res as any, next)
        expect(next.calledOnceWith(error)).to.be.true
        expect(res.json.called).to.be.false
    })
})
