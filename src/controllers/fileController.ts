import express from 'express'
import { FileService } from '../services/fileService'
import { FileEntity } from '../types/File'
import { AppRequest } from '../types/CustomExpress'
import { component, loggedMethod } from '@flowstory/node'
import { BadRequestError } from '../utils/error/Error'
import { PagedResult } from '../types/repositories'
import { parsePagingParams } from '../utils/paging'

/**
 * This class is about to provide all requests related to uploaded files via fileService
 */
@component({
    name: 'FileController',
    capability: 'file-storage',
    description: 'Handles the requests about uploaded files'
})
export class FileController {
    protected static _instance: FileController

    constructor(private fileService: FileService) { }

    static getInstance(): FileController {
        if (!this._instance) {
            this._instance = new FileController(FileService.getInstance())
        }
        return this._instance
    }

    /**
     * uploadFile controller method stores the multipart file taken from multer via fileService
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('stores one uploaded file')
    public async uploadFile(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            if (!req.file) throw new BadRequestError('file is required')
            const uploadedBy = (req as AppRequest).user?.id
            const authorizationHeader = req.headers.authorization as string
            const file: FileEntity = await this.fileService.uploadFile(req.file, { uploadedBy }, authorizationHeader)
            res.status(201).json(file)
        } catch (e) {
            next(e)
        }
    }

    /**
     * uploadFiles controller method stores several multipart files taken from multer via
     * fileService, in one request
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('stores several uploaded files')
    public async uploadFiles(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const uploadedFiles = req.files as Express.Multer.File[] | undefined
            if (!uploadedFiles || uploadedFiles.length === 0) {
                throw new BadRequestError('at least one file is required')
            }
            const uploadedBy = (req as AppRequest).user?.id
            const authorizationHeader = req.headers.authorization as string
            const files: FileEntity[] = await this.fileService.uploadFiles(
                uploadedFiles,
                { uploadedBy },
                authorizationHeader
            )
            res.status(201).json(files)
        } catch (e) {
            next(e)
        }
    }

    /**
     * getAllFiles controller method lists one page of file metadata, optionally filtered by ?category=,
     * selected by the optional ?limit= and ?offset=, together with the totalCount of all matching files
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one page of file records')
    public async getAllFiles(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const category = req.query.category as string | undefined
            const authorizationHeader = req.headers.authorization as string
            const paging = parsePagingParams(req.query)
            const page: PagedResult<FileEntity> =
                await this.fileService.getFilePage(category, paging, authorizationHeader)
            res.json(page)
        } catch (e) {
            next(e)
        }
    }

    /**
     * getFileById controller method returns one file's metadata
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one file record')
    public async getFileById(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const { id } = req.params
            const authorizationHeader = req.headers.authorization as string
            const file: FileEntity = await this.fileService.getFileById(id, authorizationHeader)
            res.json(file)
        } catch (e) {
            next(e)
        }
    }

    /**
     * downloadFile controller method streams either the original or the degraded copy of a
     * file, sourced from DMS
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('streams a file to the caller')
    public async downloadFile(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const { id } = req.params
            const quality = req.query.quality === 'low' ? 'low' : 'high'
            const authorizationHeader = req.headers.authorization as string
            const target = await this.fileService.downloadFile(id, quality, authorizationHeader)
            res.attachment(target.originalName)
            res.type(target.mimeType)
            target.stream.on('error', (err) => next(err))
            target.stream.pipe(res)
        } catch (e) {
            next(e)
        }
    }
}
