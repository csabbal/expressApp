import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { FileService } from './fileService'
import { DmsClient } from '../providers/dms/DmsClient'

describe('FileService', () => {
    let sandbox: SinonSandbox
    let dmsClient: {
        uploadFile: SinonStub, uploadFiles: SinonStub, listFiles: SinonStub,
        getFile: SinonStub, downloadFile: SinonStub
    }
    let fileService: FileService

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        dmsClient = {
            uploadFile: sandbox.stub(),
            uploadFiles: sandbox.stub(),
            listFiles: sandbox.stub(),
            getFile: sandbox.stub(),
            downloadFile: sandbox.stub()
        }
        fileService = new FileService(dmsClient as unknown as DmsClient)
    })

    afterEach(() => {
        sandbox.restore()
    })

    describe('uploadFile', () => {
        it('should forward the file, options and auth header to DmsClient.uploadFile', async () => {
            const file = {
                buffer: Buffer.from('abc'), originalname: 'a.png', mimetype: 'image/png', size: 3
            } as Express.Multer.File
            const metadata = {
                id: 'file-1', originalName: 'a.png', mimeType: 'image/png',
                size: 3, isImage: true, category: 'task'
            }
            dmsClient.uploadFile.resolves(metadata)

            const result = await fileService.uploadFile(
                file,
                { category: 'task', uploadedBy: 'user-1' },
                'Bearer token-123'
            )

            expect(result).to.deep.equal(metadata)
            expect(dmsClient.uploadFile.calledOnceWith(
                { buffer: file.buffer, originalname: 'a.png', mimetype: 'image/png' },
                { category: 'task', uploadedBy: 'user-1' },
                'Bearer token-123'
            )).to.be.true
        })
    })

    describe('uploadFiles', () => {
        it('should forward all files in one call to DmsClient.uploadFiles', async () => {
            const files = [
                { buffer: Buffer.from('a'), originalname: 'a.png', mimetype: 'image/png', size: 1 },
                { buffer: Buffer.from('b'), originalname: 'b.png', mimetype: 'image/png', size: 1 }
            ] as Express.Multer.File[]
            dmsClient.uploadFiles.resolves([])

            await fileService.uploadFiles(files, { uploadedBy: 'user-1' }, 'Bearer token-123')

            expect(dmsClient.uploadFiles.calledOnceWith(
                [
                    { buffer: files[0].buffer, originalname: 'a.png', mimetype: 'image/png' },
                    { buffer: files[1].buffer, originalname: 'b.png', mimetype: 'image/png' }
                ],
                { uploadedBy: 'user-1' },
                'Bearer token-123'
            )).to.be.true
        })
    })

    describe('getAllFiles', () => {
        it('should forward the category and auth header to DmsClient.listFiles', async () => {
            dmsClient.listFiles.resolves([])
            await fileService.getAllFiles('task', 'Bearer token-123')
            expect(dmsClient.listFiles.calledOnceWith('task', 'Bearer token-123')).to.be.true
        })
    })

    describe('getFilePage', () => {
        const files = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }))

        it('should cut the page out of the DMS list and count every matching file', async () => {
            dmsClient.listFiles.resolves(files)
            const result = await fileService.getFilePage('task', { limit: 2, offset: 1 }, 'Bearer token-123')
            expect(result).to.deep.equal({ items: [{ id: 'b' }, { id: 'c' }], totalCount: 5 })
            expect(dmsClient.listFiles.calledOnceWith('task', 'Bearer token-123')).to.be.true
        })

        it('should return every file without paging', async () => {
            dmsClient.listFiles.resolves(files)
            const result = await fileService.getFilePage(undefined, {}, 'Bearer token-123')
            expect(result).to.deep.equal({ items: files, totalCount: 5 })
        })
    })

    describe('getFileById', () => {
        it('should forward the id and auth header to DmsClient.getFile', async () => {
            const metadata = {
                id: 'file-1', originalName: 'a.png', mimeType: 'image/png',
                size: 3, isImage: true, category: null
            }
            dmsClient.getFile.resolves(metadata)
            const result = await fileService.getFileById('file-1', 'Bearer token-123')
            expect(result).to.deep.equal(metadata)
            expect(dmsClient.getFile.calledOnceWith('file-1', 'Bearer token-123')).to.be.true
        })
    })

    describe('downloadFile', () => {
        it('should forward the id, quality and auth header to DmsClient.downloadFile', async () => {
            const target = { stream: {}, mimeType: 'image/jpeg', originalName: 'a.jpg' }
            dmsClient.downloadFile.resolves(target)
            const result = await fileService.downloadFile('file-1', 'low', 'Bearer token-123')
            expect(result).to.deep.equal(target)
            expect(dmsClient.downloadFile.calledOnceWith('file-1', 'low', 'Bearer token-123')).to.be.true
        })
    })
})
