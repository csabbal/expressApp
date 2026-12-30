import { Readable } from 'stream'
import { DmsClient, dmsClient } from '../providers/dms/DmsClient'
import { FileEntity } from '../types/File'
import { component, info, loggedMethod } from '@flowstory/node'
import { PagedResult } from '../types/repositories'
import { pageOf, PagingParams } from '../utils/paging'

export interface UploadFileOptions {
    category?: string
    uploadedBy?: string
}

export interface DownloadTarget {
    stream: Readable
    mimeType: string
    originalName: string
}

@component({
    name: 'FileService',
    capability: 'file-storage',
    description: 'Stores and reads files through the external DMS'
})
export class FileService {
    protected static _instance: FileService
    constructor(protected dmsClient: DmsClient) { }

    /**
     * getInstance function provides that this class work as a singleton
     * @returns
    */
    static getInstance(): FileService {
        if (!this._instance) {
            this._instance = new FileService(dmsClient)
        }
        return this._instance
    }

    /**
     * uploadFile method delegates storage of the given multipart file to the external DMS
     * @param {Express.Multer.File} file
     * @param {UploadFileOptions} options
     * @param {string} authorizationHeader the caller's bearer token, forwarded to DMS as-is
     * @returns {FileEntity}
    */
    @loggedMethod('stores one file in the DMS')
    public async uploadFile(
        file: Express.Multer.File,
        options: UploadFileOptions,
        authorizationHeader: string
    ): Promise<FileEntity> {
        info('file ' + file.originalname)
        return await this.dmsClient.uploadFile(
            { buffer: file.buffer, originalname: file.originalname, mimetype: file.mimetype },
            options,
            authorizationHeader
        )
    }

    /**
     * uploadFiles method delegates storage of several multipart files, in one DMS request, and
     * returns their metadata in the same order they were given
     * @param {Express.Multer.File[]} files
     * @param {UploadFileOptions} options
     * @param {string} authorizationHeader the caller's bearer token, forwarded to DMS as-is
     * @returns {FileEntity[]}
    */
    @loggedMethod('stores several files in one DMS request')
    public async uploadFiles(
        files: Express.Multer.File[],
        options: UploadFileOptions,
        authorizationHeader: string
    ): Promise<FileEntity[]> {
        info('count=' + files.length)
        return await this.dmsClient.uploadFiles(
            files.map(file => ({ buffer: file.buffer, originalname: file.originalname, mimetype: file.mimetype })),
            options,
            authorizationHeader
        )
    }

    /**
     * getAllFiles method lists file records from DMS, optionally filtered by category
     * @param {string} category
     * @param {string} authorizationHeader the caller's bearer token, forwarded to DMS as-is
     * @returns {FileEntity[]}
    */
    @loggedMethod('lists the file records of the DMS')
    public async getAllFiles(category: string | undefined, authorizationHeader: string): Promise<FileEntity[]> {
        if (category) info('category=' + category)
        return await this.dmsClient.listFiles(category, authorizationHeader)
    }

    /**
     * getFilePage method lists one page of file records from DMS, optionally filtered by category,
     * together with the number of all matching records. DMS has no paging of its own, so the whole
     * list is fetched and the page is cut out of it here.
     * @param {string} category
     * @param {PagingParams} paging the optional limit and offset
     * @param {string} authorizationHeader the caller's bearer token, forwarded to DMS as-is
     * @returns {PagedResult<FileEntity>}
    */
    @loggedMethod('cuts one page out of the file records')
    public async getFilePage(
        category: string | undefined,
        paging: PagingParams,
        authorizationHeader: string
    ): Promise<PagedResult<FileEntity>> {
        const files = await this.getAllFiles(category, authorizationHeader)
        return { items: pageOf(files, paging), totalCount: files.length }
    }

    /**
     * getFileById method fetches one file record from DMS by id
     * @param {string} id
     * @param {string} authorizationHeader the caller's bearer token, forwarded to DMS as-is
     * @returns {FileEntity}
    */
    @loggedMethod('loads one file record')
    public async getFileById(id: string, authorizationHeader: string): Promise<FileEntity> {
        info('file ' + id)
        return await this.dmsClient.getFile(id, authorizationHeader)
    }

    /**
     * downloadFile method streams a file's bytes from DMS: the degraded copy when quality is
     * 'low' and one exists, otherwise the original
     * @param {string} id
     * @param {'low'|'high'} quality
     * @param {string} authorizationHeader the caller's bearer token, forwarded to DMS as-is
     * @returns {DownloadTarget}
    */
    @loggedMethod('opens a file of the DMS for streaming')
    public async downloadFile(
        id: string,
        quality: 'low' | 'high',
        authorizationHeader: string
    ): Promise<DownloadTarget> {
        info('file ' + id + ' quality=' + quality)
        return await this.dmsClient.downloadFile(id, quality, authorizationHeader)
    }
}
