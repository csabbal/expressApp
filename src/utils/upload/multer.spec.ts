import { expect } from 'chai'
import express, { RequestHandler } from 'express'
import { flowHeaders, flowStoryMiddleware } from '@flowstory/node'
import request from 'supertest'
import { multipleFileUpload, singleFileUpload } from './multer'

describe('file upload', () => {
    const upload = (middleware: RequestHandler, field: string) => {
        const app = express()
        app.use(flowStoryMiddleware)
        app.post('/', middleware, (_req, res) => { res.json(flowHeaders()) })
        return request(app).post('/')
            .set('FlowStory-Request-Id', 'upload-1')
            .attach(field, Buffer.alloc(100_000), 'a.png')
    }

    it('should keep the request ID through a single upload', async () => {
        const response = await upload(singleFileUpload('file'), 'file')
        expect(response.body).to.have.property('FlowStory-Request-Id', 'upload-1')
    })

    it('should keep the request ID through a multiple upload', async () => {
        const response = await upload(multipleFileUpload('files'), 'files')
        expect(response.body).to.have.property('FlowStory-Request-Id', 'upload-1')
    })
})
