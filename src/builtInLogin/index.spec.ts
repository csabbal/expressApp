import { expect } from 'chai'
import express from 'express'
import jwt from 'jsonwebtoken'
import sinon, { SinonSandbox } from 'sinon'
import request from 'supertest'
import { addPassportToApp, requireJwt, tokenLogins, verifyPrivileges } from '../providers/auth'
import { addBuiltInLogin } from './index'
import { userPermissionsRepository, userRepository } from './repositories'
import { jwtSecret } from './settings'
import crypt from './utils/Crypt'

describe('built-in login', () => {
    let sandbox: SinonSandbox
    let app: express.Express
    let password: string
    let secureCode: string
    const HOUR = 60 * 60
    const now = () => Math.floor(Date.now() / 1000)

    before(async () => {
        password = await crypt.hashValue('right-password')
        secureCode = await crypt.hashValue('secure-code')
        app = express()
        app.use(express.json())
        addPassportToApp(app)
        const router = express.Router()
        router.get('/protected', requireJwt, verifyPrivileges([{ component: 'movie', privilege: 'read' }]),
            (req, res) => { res.json(req.user) })
        // added after the routes, as in src/index.ts
        addBuiltInLogin(tokenLogins, router)
        app.use('/api', router)
    })

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        const user = { id: 'user-1', name: 'jdoe', email: 'jdoe@example.com', password, jwtSecureCode: 'secure-code' }
        sandbox.stub(userRepository, 'findOne').resolves(user as any)
        sandbox.stub(userPermissionsRepository, 'findOne')
            .resolves({ permissions: [{ component: 'movie', privilege: 'read' }] } as any)
    })
    afterEach(() => {
        sandbox.restore()
    })

    const login = (word: string) => request(app).post('/api/auth/local').send({ username: 'jdoe', password: word })
    const open = (token: string) => request(app).get('/api/protected').set('Authorization', `Bearer ${token}`)
    const sign = (claims: object, secret = jwtSecret) =>
        jwt.sign({ id: 'user-1', jwtSecureCode: secureCode, ...claims }, secret)

    it('should give a token that opens a protected route and ends after 12 hours', async () => {
        const { body } = await login('right-password').expect(200)
        const { iat, exp } = jwt.decode(body.token) as jwt.JwtPayload
        expect(exp - iat).to.equal(12 * HOUR)
        const answer = await open(body.token).expect(200)
        expect(answer.body).to.include({ id: 'user-1', username: 'jdoe' })
        expect(answer.body).to.not.have.any.keys('password', 'jwtSecureCode')
    })

    it('should answer 401 to a wrong password', async () => {
        await login('wrong-password').expect(401)
    })

    it('should use the current permissions, not those of the token', async () => {
        (userPermissionsRepository.findOne as sinon.SinonStub).resolves(null)
        await open(sign({ permissions: [{ component: 'all', privilege: 'read' }] })).expect(403)
    })

    it('should refuse an expired token', async () => {
        await open(sign({ iat: now() - 2 * HOUR, exp: now() - HOUR })).expect(401)
    })

    it('should refuse a token of the earlier versions, which has no end date, after 12 hours', async () => {
        await open(sign({ expiresIn: '12h', iat: now() - 13 * HOUR })).expect(401)
    })

    it('should refuse a token signed with another secret', async () => {
        await open(sign({}, 'test')).expect(401)
    })

    it('should refuse a request without a token', async () => {
        await request(app).get('/api/protected').expect(401)
    })
})
