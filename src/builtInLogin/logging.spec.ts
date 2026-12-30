import { expect } from 'chai'
import express from 'express'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { closeFlowStory, flowStoryMiddleware, initFlowStory } from '@flowstory/node'
import sinon from 'sinon'
import request from 'supertest'
import { SignupController } from './controllers/signupController'
import { UserRepository } from './repositories/User.repository'
import { SignupService } from './services/signupService'

describe('the log of the built-in login', () => {
    let logDir: string

    beforeEach(() => {
        logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'flowstory-'))
        initFlowStory({ app: 'express-app', logDir, level: 'debug', console: false, flow: true, maskKeys: ['code'] })
    })

    afterEach(async () => {
        await closeFlowStory()
        fs.rmSync(logDir, { recursive: true, force: true })
    })

    it('should never write a password or a secure code to the log, not even with every input recorded', async () => {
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
})
