import express from 'express'
import request from 'supertest'
import router from './index'

describe('router', () => {
    const app = express().use('/api', router)

    it('should not give the resources without a token', async () => {
        await request(app).get('/api/flowstory/resources').expect(401)
    })

    it('should give the API description to everybody', async () => {
        await request(app).get('/api/docs/').expect(200)
    })
})
