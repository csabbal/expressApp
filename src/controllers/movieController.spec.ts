import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { MovieController } from './movieController'
import { BadRequestError } from '../utils/error/Error'

const input = {
    title: 'Inception', description: 'A thief.', releaseDate: '2010-07-16', rating: 8.8,
    genre: 'Science Fiction', duration: '148 min', director: 'Christopher Nolan'
}

describe('MovieController', () => {
    let sandbox: SinonSandbox
    let movieService: Record<string, SinonStub>
    let controller: MovieController
    let res: { status: SinonStub, json: SinonStub, type: SinonStub }
    let next: SinonStub

    const answer = { id: 'answer' }
    const request = (parts: object) => ({
        user: { id: 'user-1', permissions: [] }, headers: { authorization: 'Bearer t' },
        params: {}, query: {}, body: {}, ...parts
    }) as any

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        movieService = {}
        for (const method of ['getAll', 'getById', 'create', 'update', 'delete', 'uploadImage']) {
            movieService[method] = sandbox.stub().resolves(answer)
        }
        controller = new MovieController(movieService as any)
        res = { status: sandbox.stub().returnsThis(), json: sandbox.stub(), type: sandbox.stub() }
        next = sandbox.stub()
    })

    afterEach(() => {
        sandbox.restore()
    })

    it('getAll should pass on the checked list settings', async () => {
        await controller.getAll(request({ query: { limit: '5', filter: 'inc' } }), res as any, next)
        expect(movieService.getAll.args).to.deep.equal(
            [[{ limit: 5, offset: undefined, filter: 'inc', sort: undefined }]])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('getAll should refuse a wrong limit', async () => {
        await controller.getAll(request({ query: { limit: '-1' } }), res as any, next)
        expect(next.args[0][0]).to.be.instanceOf(BadRequestError)
        expect(movieService.getAll.called).to.be.false
    })

    it('getById should ask for the movie of the path', async () => {
        await controller.getById(request({ params: { id: 'movie-1' } }), res as any, next)
        expect(movieService.getById.args).to.deep.equal([['movie-1']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('create should answer 201 and pass on only the allowed fields', async () => {
        await controller.create(request({ body: { ...input, timesWatched: 9 } }), res as any, next)
        expect(movieService.create.args).to.deep.equal([[input]])
        expect(res.status.calledOnceWith(201)).to.be.true
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('create should refuse a wrong body', async () => {
        await controller.create(request({ body: { ...input, rating: 11 } }), res as any, next)
        expect(next.args[0][0]).to.be.instanceOf(BadRequestError)
        expect(movieService.create.called).to.be.false
    })

    it('update should pass on the id and only the allowed fields', async () => {
        await controller.update(request({ params: { id: 'movie-1' }, body: { ...input, id: 'x' } }), res as any, next)
        expect(movieService.update.args).to.deep.equal([['movie-1', input]])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('update should refuse a wrong body', async () => {
        await controller.update(request({ params: { id: 'movie-1' }, body: {} }), res as any, next)
        expect(next.args[0][0]).to.be.instanceOf(BadRequestError)
        expect(movieService.update.called).to.be.false
    })

    it('delete should delete the movie of the path', async () => {
        await controller.delete(request({ params: { id: 'movie-1' } }), res as any, next)
        expect(movieService.delete.args).to.deep.equal([['movie-1']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('uploadImage should pass on the file, the caller and the token', async () => {
        await controller.uploadImage(request({ params: { id: 'movie-1' }, file: { size: 1 } }), res as any, next)
        expect(movieService.uploadImage.args).to.deep.equal([['movie-1', { size: 1 }, 'user-1', 'Bearer t']])
        expect(res.json.calledOnceWith(answer)).to.be.true
    })

    it('uploadImage should refuse a request without a file', async () => {
        await controller.uploadImage(request({ params: { id: 'movie-1' } }), res as any, next)
        expect(next.args[0][0]).to.be.instanceOf(BadRequestError)
        expect(movieService.uploadImage.called).to.be.false
    })

    it('should pass the error of the service to next', async () => {
        const error = new Error('database is gone')
        movieService.getAll.rejects(error)
        await controller.getAll(request({ query: { limit: '5', filter: 'inc' } }), res as any, next)
        expect(next.calledOnceWith(error)).to.be.true
        expect(res.json.called).to.be.false
    })

    it('downloadImage should stream the file, and pass an error of the stream to next', async () => {
        const stream = { on: sandbox.stub(), pipe: sandbox.stub() }
        movieService.downloadImage = sandbox.stub().resolves({ stream, mimeType: 'image/png' })
        const req = request({ params: { id: 'movie-1' }, query: { quality: 'low' } })
        await controller.downloadImage(req, res as any, next)
        expect(movieService.downloadImage.args).to.deep.equal([['movie-1', 'low', 'Bearer t']])
        expect(res.type.calledOnceWith('image/png')).to.be.true
        expect(stream.pipe.calledOnceWith(res)).to.be.true
        const error = new Error('broken')
        stream.on.args[0][1](error)
        expect(next.calledOnceWith(error)).to.be.true
    })
})
