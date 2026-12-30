import { expect } from 'chai'
import express from 'express'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { closeFlowStory, FlowEvent, flowStoryMiddleware, getRequestLog, initFlowStory } from '@flowstory/node'
import sinon from 'sinon'
import request from 'supertest'
import { MovieController } from './movieController'
import { MovieRepository } from '../repositories/Movie.repository'
import { MovieService } from '../services/movieService'

describe('the log of a request', () => {
    let logDir: string

    beforeEach(() => {
        logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flowstory-'))
        initFlowStory({ app: 'express-app', logDir, level: 'debug', console: false, flow: true, maskKeys: ['code'] })
    })

    afterEach(async () => {
        await closeFlowStory()
        fs.rmSync(logDir, { recursive: true, force: true })
    })

    it('should record the calls of a request from the controller to the repository', async () => {
        const model = { findOne: sinon.stub().resolves(null), db: { name: 'movie' }, collection: { name: 'movies' } }
        const service = new MovieService(new MovieRepository(model as any), {} as any, {} as any, {} as any)
        const controller = new MovieController(service)
        const app = express().use(flowStoryMiddleware)
        app.get('/api/movie/:id', controller.getById.bind(controller))
        await request(app).get('/api/movie/1').set('FlowStory-Request-Id', 'movie-1')
        await closeFlowStory()

        const events = (await getRequestLog('movie-1', { logDir })).map(entry => entry.data as FlowEvent)
        const starts = events.filter(event => event?.event === 'starts')
        expect(starts.map(({ component, method }) => `${component}.${method}`)).to.deep.equal(
            ['HTTP.GET /api/movie/1', 'MovieController.getById', 'MovieService.getById',
                'MovieRepository.findOne'])
        expect(starts[3].resource).to.deep.equal({ kind: 'database', name: 'movie', table: 'movies' })
    })
})
