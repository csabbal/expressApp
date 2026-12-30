import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { MovieService } from './movieService'
import { NotFoundError } from '../utils/error/Error'

describe('MovieService', () => {
    let sandbox: SinonSandbox
    let movieRepository: Record<string, SinonStub>
    let reviewRepository: { deleteMany: SinonStub }
    let viewingRepository: { deleteMany: SinonStub }
    let fileService: { uploadFile: SinonStub, downloadFile: SinonStub }
    let movieService: MovieService

    const input = {
        title: 'Inception', description: 'A thief.', releaseDate: '2010-07-16', rating: 8.8,
        genre: 'Science Fiction', duration: '148 min', director: 'Christopher Nolan'
    }
    const view = { ...input, id: 'movie-1', image: 'file-1', timesWatched: 2 }
    const stored = { ...view, _id: 'internal', __v: 0 }
    const file = { originalname: 'poster.png' } as Express.Multer.File

    const rejection = (promise: Promise<unknown>) => promise.then(() => null, e => e)

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        movieRepository = {
            findWithParams: sandbox.stub().resolves([stored]),
            countWithParams: sandbox.stub().resolves(41),
            findOne: sandbox.stub().resolves(stored),
            create: sandbox.stub().callsFake(async data => ({ ...data, _id: 'internal' })),
            updateOne: sandbox.stub().resolves(stored),
            deleteOne: sandbox.stub().resolves(stored),
            increment: sandbox.stub().resolves()
        }
        reviewRepository = { deleteMany: sandbox.stub().resolves(1) }
        viewingRepository = { deleteMany: sandbox.stub().resolves(1) }
        fileService = {
            uploadFile: sandbox.stub().resolves({ id: 'file-1' }),
            downloadFile: sandbox.stub().resolves({ mimeType: 'image/png' })
        }
        movieService = new MovieService(
            movieRepository as any, reviewRepository as any, viewingRepository as any, fileService as any
        )
    })

    afterEach(() => {
        sandbox.restore()
    })

    it('getAll should return the public fields of one page and the count of all pages', async () => {
        expect(await movieService.getAll({ limit: 1, filter: 'inc' })).to.deep.equal({ items: [view], totalCount: 41 })
        expect(movieRepository.countWithParams.args[0][0]).to.include({ filter: 'inc' })
    })

    it('getById should return the public fields', async () => {
        expect(await movieService.getById('movie-1')).to.deep.equal(view)
    })

    it('create should give the movie an id, no image and no viewings', async () => {
        const { id, ...movie } = await movieService.create(input)
        expect(id).to.be.a('string').and.not.empty
        expect(movie).to.deep.equal({ ...input, image: null, timesWatched: 0 })
    })

    it('update should write only the given fields', async () => {
        expect(await movieService.update('movie-1', input)).to.deep.equal(view)
        expect(movieRepository.updateOne.args[0]).to.deep.equal([{ id: 'movie-1' }, input])
    })

    it('delete should remove the reviews and viewings of the movie too', async () => {
        expect(await movieService.delete('movie-1')).to.deep.equal(view)
        expect(reviewRepository.deleteMany.calledOnceWith({ movieId: 'movie-1' })).to.be.true
        expect(viewingRepository.deleteMany.calledOnceWith({ movieId: 'movie-1' })).to.be.true
    })

    it('countWatched should add one on the server', async () => {
        await movieService.countWatched('movie-1')
        expect(movieRepository.increment.calledOnceWith({ id: 'movie-1' }, 'timesWatched')).to.be.true
    })

    it('uploadImage should store the file under the movie category and link it', async () => {
        expect(await movieService.uploadImage('movie-1', file, 'user-1', 'Bearer t')).to.deep.equal(view)
        expect(fileService.uploadFile.calledOnceWith(file, { category: 'movie', uploadedBy: 'user-1' }, 'Bearer t'))
            .to.be.true
        expect(movieRepository.updateOne.calledOnceWith({ id: 'movie-1' }, { image: 'file-1' })).to.be.true
    })

    it('downloadImage should open the linked file with the token of the caller', async () => {
        await movieService.downloadImage('movie-1', 'low', 'Bearer t')
        expect(fileService.downloadFile.calledOnceWith('file-1', 'low', 'Bearer t')).to.be.true
    })

    it('downloadImage should answer 404 for a movie without an image', async () => {
        movieRepository.findOne.resolves({ ...stored, image: null })
        const error = await rejection(movieService.downloadImage('movie-1', 'low', 'Bearer t'))
        expect(error).to.be.instanceOf(NotFoundError)
    })

    describe('when the movie does not exist', () => {
        beforeEach(() => {
            for (const method of ['findOne', 'updateOne', 'deleteOne']) movieRepository[method].resolves(null)
        })

        const calls: Record<string, () => Promise<unknown>> = {
            getById: () => movieService.getById('gone'),
            update: () => movieService.update('gone', input),
            delete: () => movieService.delete('gone'),
            uploadImage: () => movieService.uploadImage('gone', file, 'user-1', 'Bearer t'),
            downloadImage: () => movieService.downloadImage('gone', 'low', 'Bearer t')
        }
        for (const [name, call] of Object.entries(calls)) {
            it(`${name} should answer 404 and touch nothing else`, async () => {
                expect(await rejection(call())).to.be.instanceOf(NotFoundError)
                expect(fileService.uploadFile.called).to.be.false
                expect(reviewRepository.deleteMany.called).to.be.false
            })
        }
    })
})
