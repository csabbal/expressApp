import dotenv from 'dotenv'
import axios, { AxiosInstance } from 'axios'
import FormData from 'form-data'
import { Readable } from 'stream'
import { connectAxios } from '@flowstory/node'
import { FileEntity } from '../../types/File'
import { NotFoundError } from '../../utils/error/Error'
dotenv.config()

export interface DmsFileInput {
    buffer: Buffer
    originalname: string
    mimetype: string
}

export interface DmsUploadOptions {
    category?: string
    uploadedBy?: string
}

export interface DmsDownloadResult {
    stream: Readable
    mimeType: string
    originalName: string
}

/**
 * Thin wrapper around the external DMS (Document Management System) REST API.
 * DMS validates the same OIDC-issued bearer tokens this app already trusts, so every
 * method here forwards the caller's Authorization header verbatim rather than deriving
 * its own credential.
 */
export class DmsClient {
    constructor(protected http: AxiosInstance) { }

    async uploadFile(
        file: DmsFileInput,
        options: DmsUploadOptions,
        authorizationHeader: string
    ): Promise<FileEntity> {
        const form = new FormData()
        form.append('file', file.buffer, { filename: file.originalname, contentType: file.mimetype })
        if (options.category) form.append('category', options.category)
        if (options.uploadedBy) form.append('uploadedBy', options.uploadedBy)

        const response = await this.http.post<FileEntity>('/api/file', form, {
            headers: { ...form.getHeaders(), Authorization: authorizationHeader }
        })
        return response.data
    }

    async uploadFiles(
        files: DmsFileInput[],
        options: DmsUploadOptions,
        authorizationHeader: string
    ): Promise<FileEntity[]> {
        const form = new FormData()
        for (const file of files) {
            form.append('files', file.buffer, { filename: file.originalname, contentType: file.mimetype })
        }
        if (options.category) form.append('category', options.category)
        if (options.uploadedBy) form.append('uploadedBy', options.uploadedBy)

        const response = await this.http.post<FileEntity[]>('/api/file/multiple', form, {
            headers: { ...form.getHeaders(), Authorization: authorizationHeader }
        })
        return response.data
    }

    async listFiles(category: string | undefined, authorizationHeader: string): Promise<FileEntity[]> {
        const response = await this.http.get<FileEntity[]>('/api/file/all', {
            headers: { Authorization: authorizationHeader },
            params: category ? { category } : undefined
        })
        return response.data
    }

    async getFile(id: string, authorizationHeader: string): Promise<FileEntity> {
        try {
            const response = await this.http.get<FileEntity>(`/api/file/${id}`, {
                headers: { Authorization: authorizationHeader }
            })
            return response.data
        } catch (e) {
            throw this.mapKnownErrors(e, id)
        }
    }

    async downloadFile(
        id: string,
        quality: 'low' | 'high',
        authorizationHeader: string
    ): Promise<DmsDownloadResult> {
        try {
            const response = await this.http.get(`/api/file/${id}/download`, {
                headers: { Authorization: authorizationHeader },
                params: { quality },
                responseType: 'stream'
            })
            const originalName = this.extractFilename(response.headers['content-disposition']) ?? id
            const mimeType = String(response.headers['content-type'] ?? 'application/octet-stream')
            return { stream: response.data as Readable, mimeType, originalName }
        } catch (e) {
            throw this.mapKnownErrors(e, id)
        }
    }

    private mapKnownErrors(e: unknown, id: string): unknown {
        if (axios.isAxiosError(e) && e.response?.status === 404) {
            return new NotFoundError(`file not found: ${id}`, 'file not found')
        }
        if (axios.isAxiosError(e) && (e.response?.status === 401 || e.response?.status === 403)) {
            const status = e.response.status
            const message = `DMS rejected the request for file ${id} with status ${status}`
            const error = new Error(message) as Error & { statusCode: number }
            error.statusCode = status
            return error
        }
        return e
    }

    private extractFilename(contentDisposition?: string): string | undefined {
        if (!contentDisposition) return undefined
        const match = /filename="?([^"]+)"?/.exec(contentDisposition)
        return match?.[1]
    }
}

/**
 * Whether the app stores files. Without DMS_API_URL the routes of the files are not mounted, so the
 * client below is never used.
 */
export const isDmsConfigured = Boolean(process.env.DMS_API_URL)

export const dmsClient = new DmsClient(
    connectAxios(axios.create({ baseURL: process.env.DMS_API_URL, timeout: 10000 }))
)
