import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { ViewingService } from './viewingService'
import { ConflictError, NotFoundError } from '../utils/error/Error'

describe('ViewingService', () => {
    let sandbox: SinonSandbox
    let viewingRepository: Record<string, SinonStub>
    let movieService: { getById: SinonStub, countWatched: SinonStub }
    let viewingService: ViewingService

    const open = { id: 'viewing-1', movieId: 'movie-1', userId: 'user-1', startedAt: new Date(), endedAt: null }
    const ended = { ...open, endedAt: new Date() }
    const stored = (viewing: object) => ({ ...viewing, _id: 'internal', __v: 0 })
    const duplicate = Object.assign(new Error('E11000'), { code: 11000 })

    const rejection = (promise: Promise<unknown>) => promise.then(() => null, e => e)

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        viewingRepository = {
            findWithParams: sandbox.stub().resolves([stored(open)]),
            count: sandbox.stub().resolves(3),
            findOne: sandbox.stub().resolves(null),
            create: sandbox.stub().callsFake(async data => stored(data)),
            updateOne: sandbox.stub().resolves(stored(ended))
        }
        movieService = { getById: sandbox.stub().resolves({ id: 'movie-1' }), countWatched: sandbox.stub().resolves() }
        viewingService = new ViewingService(viewingRepository as any, movieService as any)
    })

    afterEach(() => {
        sandbox.restore()
    })

    describe('start', () => {
        it('should open a viewing of the caller', async () => {
            const { id, startedAt, ...viewing } = await viewingService.start('user-1', 'movie-1')
            expect(id).to.be.a('string').and.not.empty
            expect(startedAt).to.be.instanceOf(Date)
            expect(viewing).to.deep.equal({ movieId: 'movie-1', userId: 'user-1', endedAt: null })
        })

        it('should return the viewing that is already open', async () => {
            viewingRepository.findOne.resolves(stored(open))
            expect(await viewingService.start('user-1', 'movie-1')).to.deep.equal(open)
            expect(viewingRepository.create.called).to.be.false
        })

        it('should return the viewing of the other request when both start at the same moment', async () => {
            viewingRepository.findOne.onSecondCall().resolves(stored(open))
            viewingRepository.create.rejects(duplicate)
            expect(await viewingService.start('user-1', 'movie-1')).to.deep.equal(open)
        })

        it('should pass on any other error', async () => {
            const error = new Error('connection lost')
            viewingRepository.create.rejects(error)
            expect(await rejection(viewingService.start('user-1', 'movie-1'))).to.equal(error)
        })

        it('should answer 404 when the movie does not exist', async () => {
            movieService.getById.rejects(new NotFoundError('movie not found'))
            expect(await rejection(viewingService.start('user-1', 'gone'))).to.be.instanceOf(NotFoundError)
            expect(viewingRepository.create.called).to.be.false
        })
    })

    describe('end', () => {
        it('should close only an open viewing of the caller, and count it on the movie', async () => {
            expect(await viewingService.end('user-1', 'viewing-1')).to.deep.equal(ended)
            const [filter, change] = viewingRepository.updateOne.args[0]
            expect(filter).to.deep.equal({ id: 'viewing-1', userId: 'user-1', endedAt: null })
            expect(change.endedAt).to.be.instanceOf(Date)
            expect(movieService.countWatched.calledOnceWith('movie-1')).to.be.true
        })

        it('should answer 409 and count nothing when it has already ended', async () => {
            viewingRepository.updateOne.resolves(null)
            viewingRepository.findOne.resolves(stored(ended))
            expect(await rejection(viewingService.end('user-1', 'viewing-1'))).to.be.instanceOf(ConflictError)
            expect(movieService.countWatched.called).to.be.false
        })

        it("should answer 404 to somebody else's viewing", async () => {
            viewingRepository.updateOne.resolves(null)
            expect(await rejection(viewingService.end('user-2', 'viewing-1'))).to.be.instanceOf(NotFoundError)
        })
    })

    it('getAll should list and count only the viewings of the caller, the newest first', async () => {
        expect(await viewingService.getAll('user-1', {})).to.deep.equal({ items: [open], totalCount: 3 })
        const [options, scope] = viewingRepository.findWithParams.args[0]
        expect(options.sort[0]).to.deep.equal({ field: 'startedAt', direction: 'desc' })
        expect(scope).to.deep.equal({ userId: 'user-1' })
        expect(viewingRepository.count.calledOnceWith({ userId: 'user-1' })).to.be.true
    })

    it('getById should search only among the viewings of the caller', async () => {
        expect(await rejection(viewingService.getById('user-2', 'viewing-1'))).to.be.instanceOf(NotFoundError)
        expect(viewingRepository.findOne.calledOnceWith({ id: 'viewing-1', userId: 'user-2' })).to.be.true
    })
})
