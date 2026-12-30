import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { AxiosError, AxiosInstance } from 'axios'
import { DmsClient } from './DmsClient'
import { NotFoundError } from '../../utils/error/Error'

describe('DmsClient', () => {
    let sandbox: SinonSandbox
    let http: { post: SinonStub, get: SinonStub }
    let dmsClient: DmsClient

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        http = {
            post: sandbox.stub(),
            get: sandbox.stub()
        }
        dmsClient = new DmsClient(http as unknown as AxiosInstance)
    })

    afterEach(() => {
        sandbox.restore()
    })

    describe('uploadFile', () => {
        it('should POST the file as multipart/form-data with the forwarded auth header', async () => {
            const metadata = {
                id: 'file-1', originalName: 'a.png', mimeType: 'image/png',
                size: 3, isImage: true, category: 'task'
            }
            http.post.resolves({ data: metadata })

            const result = await dmsClient.uploadFile(
                { buffer: Buffer.from('abc'), originalname: 'a.png', mimetype: 'image/png' },
                { category: 'task', uploadedBy: 'user-1' },
                'Bearer token-123'
            )

            expect(result).to.deep.equal(metadata)
            expect(http.post.calledOnce).to.be.true
            const [url, form, config] = http.post.firstCall.args
            expect(url).to.equal('/api/file')
            expect(form.getHeaders).to.be.a('function')
            expect(config.headers.Authorization).to.equal('Bearer token-123')
        })
    })

    describe('uploadFiles', () => {
        it('should POST all files in one multipart request to /api/file/multiple', async () => {
            const metadata = [{
                id: 'file-1', originalName: 'a.png', mimeType: 'image/png',
                size: 3, isImage: true, category: null
            }]
            http.post.resolves({ data: metadata })

            const result = await dmsClient.uploadFiles(
                [{ buffer: Buffer.from('abc'), originalname: 'a.png', mimetype: 'image/png' }],
                {},
                'Bearer token-123'
            )

            expect(result).to.deep.equal(metadata)
            const [url] = http.post.firstCall.args
            expect(url).to.equal('/api/file/multiple')
        })
    })

    describe('listFiles', () => {
        it('should GET /api/file/all without params when no category given', async () => {
            http.get.resolves({ data: [] })
            await dmsClient.listFiles(undefined, 'Bearer token-123')
            const [url, config] = http.get.firstCall.args
            expect(url).to.equal('/api/file/all')
            expect(config.params).to.be.undefined
            expect(config.headers.Authorization).to.equal('Bearer token-123')
        })

        it('should GET /api/file/all with category filter as a query param', async () => {
            http.get.resolves({ data: [] })
            await dmsClient.listFiles('task', 'Bearer token-123')
            const [, config] = http.get.firstCall.args
            expect(config.params).to.deep.equal({ category: 'task' })
        })
    })

    describe('getFile', () => {
        it('should GET /api/file/{id} and return the metadata', async () => {
            const metadata = {
                id: 'file-1', originalName: 'a.png', mimeType: 'image/png',
                size: 3, isImage: true, category: null
            }
            http.get.resolves({ data: metadata })
            const result = await dmsClient.getFile('file-1', 'Bearer token-123')
            expect(result).to.deep.equal(metadata)
            const [url] = http.get.firstCall.args
            expect(url).to.equal('/api/file/file-1')
        })

        it('should throw NotFoundError when DMS responds 404', async () => {
            const error = { isAxiosError: true, response: { status: 404 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.getFile('missing-id', 'Bearer token-123')
                expect.fail('expected NotFoundError to be thrown')
            } catch (e) {
                expect(e).to.be.instanceOf(NotFoundError)
            }
        })

        it('should rethrow non-404 errors as-is', async () => {
            const error = { isAxiosError: true, response: { status: 500 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.getFile('file-1', 'Bearer token-123')
                expect.fail('expected error to be thrown')
            } catch (e) {
                expect(e).to.equal(error)
            }
        })

        it('should throw an error with statusCode 401 when DMS responds 401', async () => {
            const error = { isAxiosError: true, response: { status: 401 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.getFile('file-1', 'Bearer token-123')
                expect.fail('expected error to be thrown')
            } catch (e) {
                expect((e as any).statusCode).to.equal(401)
            }
        })

        it('should throw an error with statusCode 403 when DMS responds 403', async () => {
            const error = { isAxiosError: true, response: { status: 403 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.getFile('file-1', 'Bearer token-123')
                expect.fail('expected error to be thrown')
            } catch (e) {
                expect((e as any).statusCode).to.equal(403)
            }
        })
    })

    describe('downloadFile', () => {
        it('should GET the stream with the quality query param and map response headers', async () => {
            const stream = {}
            http.get.resolves({
                data: stream,
                headers: { 'content-type': 'image/jpeg', 'content-disposition': 'attachment; filename="a.jpg"' }
            })

            const result = await dmsClient.downloadFile('file-1', 'low', 'Bearer token-123')

            expect(result.stream).to.equal(stream)
            expect(result.mimeType).to.equal('image/jpeg')
            expect(result.originalName).to.equal('a.jpg')
            const [url, config] = http.get.firstCall.args
            expect(url).to.equal('/api/file/file-1/download')
            expect(config.params).to.deep.equal({ quality: 'low' })
            expect(config.responseType).to.equal('stream')
        })

        it('should fall back to the id when no content-disposition header is present', async () => {
            http.get.resolves({ data: {}, headers: { 'content-type': 'application/pdf' } })
            const result = await dmsClient.downloadFile('file-1', 'high', 'Bearer token-123')
            expect(result.originalName).to.equal('file-1')
        })

        it('should throw NotFoundError when DMS responds 404', async () => {
            const error = { isAxiosError: true, response: { status: 404 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.downloadFile('missing-id', 'high', 'Bearer token-123')
                expect.fail('expected NotFoundError to be thrown')
            } catch (e) {
                expect(e).to.be.instanceOf(NotFoundError)
            }
        })

        it('should throw an error with statusCode 401 when DMS responds 401', async () => {
            const error = { isAxiosError: true, response: { status: 401 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.downloadFile('file-1', 'high', 'Bearer token-123')
                expect.fail('expected error to be thrown')
            } catch (e) {
                expect((e as any).statusCode).to.equal(401)
            }
        })

        it('should throw an error with statusCode 403 when DMS responds 403', async () => {
            const error = { isAxiosError: true, response: { status: 403 } } as AxiosError
            http.get.rejects(error)
            try {
                await dmsClient.downloadFile('file-1', 'high', 'Bearer token-123')
                expect.fail('expected error to be thrown')
            } catch (e) {
                expect((e as any).statusCode).to.equal(403)
            }
        })
    })
})
