import { expect } from 'chai'
import express from 'express'
import fs from 'fs'
import os from 'os'
import path from 'path'
import {
    closeFlowStory, FlowEvent, flowStoryMiddleware, getRequestLog, initFlowStory
} from '@flowstory/node'
import sinon from 'sinon'
import request from 'supertest'
import { SignupController } from '../builtInLogin/controllers/signupController' // [BUILT-IN LOGIN]
import { UserRepository } from '../builtInLogin/repositories/User.repository' // [BUILT-IN LOGIN]
import { SignupService } from '../builtInLogin/services/signupService' // [BUILT-IN LOGIN]
import { MovieController } from '../controllers/movieController' // [EXAMPLE]
import { MovieRepository } from '../repositories/Movie.repository' // [EXAMPLE]
import router from '../routes/index'
import { MovieService } from '../services/movieService' // [EXAMPLE]

describe('flowStory', () => {
    let logDir: string

    const start = () => {
        logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flowstory-'))
        initFlowStory({ app: 'express-app', logDir, level: 'debug', console: false, flow: true, maskKeys: ['code'] })
    }

    afterEach(async () => {
        await closeFlowStory()
        if (logDir) fs.rmSync(logDir, { recursive: true, force: true })
    })

    // [EXAMPLE] start
    it('should record the calls of a request from the controller to the repository', async () => {
        start()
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
    // [EXAMPLE] end

    // [BUILT-IN LOGIN] start
    it('should never write a password or a secure code to the log, not even with every input recorded', async () => {
        start()
        const model = { findOne: sinon.stub().resolves(null), create: sinon.stub().callsFake(async user => user) }
        const service = new SignupService(new UserRepository(model as any))
        const controller = new SignupController(service)
        const app = express().use(express.json()).use(flowStoryMiddleware)
        app.post('/api/signup/local', controller.signupLocal.bind(controller))
        await request(app).post('/api/signup/local')
            .send({ username: 'jdoe', email: 'jdoe@example.com', password: 'plain-password' }).expect(201)
        await closeFlowStory()

        const text = fs.readdirSync(logDir).map(file => fs.readFileSync(path.join(logDir, file), 'utf8')).join()
        const { password, jwtSecureCode } = model.create.args[0][0]
        expect(text).to.contain('SignupService')
        for (const secret of ['plain-password', password, jwtSecureCode]) expect(text).to.not.contain(secret)
    })
    // [BUILT-IN LOGIN] end

    it('should not give the resources without a token', async () => {
        const app = express().use('/api', router)
        await request(app).get('/api/flowstory/resources').expect(401)
    })
})
