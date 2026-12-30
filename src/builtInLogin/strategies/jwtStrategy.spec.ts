import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { UserRepository } from '../repositories/User.repository'
import { UserPermissionsRepository } from '../repositories/UserPermissions.repository'
import { JWTStrategy } from './jwtStrategy'

let sandbox: SinonSandbox

describe('JWTStrategy', () => {
    let jwtStrategyInstance: JWTStrategy
    let userRepository: { create: SinonStub, findOne: SinonStub }
    let userPermissionsRepository: { findOne: SinonStub }
    let jwtHandler: { sign: SinonStub }
    let crypt: { hashValue: SinonStub, checkValue: SinonStub }
    const options = {
        authorizationURL: 'authURL',
        tokenURL: 'tokenURL',
        clientID: 'clientId',
        clientSecret: 'secretId',
        callbackURL: `callback`,
        proxy: true
    }
    const mockUser = {
        id: '1',
        name: 'test',
        fullName: 'given family',
        email: 'test@gmail.com',
        password: 'testpassword',
        jwtSecureCode: 'test'
    }
    const profile = {
        displayName: 'test',
        id: 'test',
        emails: [{ value: 'test@gmail.com' }],
        fullName: 'testname',
        jwtSecureCode: 'secure',
        name: { givenName: 'given', familyName: 'family' }
    }

    let oauth2: {
        Strategy: SinonStub
    }
    const jwtSecret = 'secret'
    beforeEach(() => {
        sandbox = sinon.createSandbox()
        oauth2 = { Strategy: sandbox.stub() }
        userRepository = {
            create: sandbox.stub().resolves(mockUser),
            findOne: sandbox.stub().resolves(mockUser)
        } as any
        crypt = {
            hashValue: sandbox.stub().resolves('hashtoken'),
            checkValue: sandbox.stub().resolves(true)
        } as any
        userPermissionsRepository = {
            findOne: sandbox.stub().resolves({ permissions: [{ component: 'all', privilege: 'read' }] })
        } as any
        jwtHandler = {
            sign: sandbox.stub().resolves('token')
        } as any
        jwtStrategyInstance = new JWTStrategy(options,
            userRepository as unknown as UserRepository,
            userPermissionsRepository as unknown as UserPermissionsRepository,
            oauth2,
            jwtHandler,
            crypt,
            jwtSecret
        )
    })
    afterEach(() => {
        sandbox.restore()
    })

    describe('verifyUser', () => {
        it('should return false when the payload has no id or jwtSecureCode', async () => {
            expect(await jwtStrategyInstance.verifyUser({})).to.equal(false)
            expect(userRepository.findOne.called).to.be.false
        })
        it('should return the user with the current permissions and without any secret', async () => {
            const result = await jwtStrategyInstance.verifyUser(profile)
            expect(userPermissionsRepository.findOne.calledOnceWith({ userId: mockUser.id })).to.be.true
            expect(result).to.deep.equal({
                id: mockUser.id,
                email: mockUser.email,
                username: mockUser.name,
                permissions: [{ component: 'all', privilege: 'read' }]
            })
        })
        it('should return no permissions when the user has none stored', async () => {
            userPermissionsRepository.findOne.resolves(null)
            const result = await jwtStrategyInstance.verifyUser(profile)
            expect(result).to.have.deep.property('permissions', [])
        })
        it('should call checkValue with jwtsecurecode of user returned and the one contained by payload', async () => {
            crypt.checkValue.resolves(true)
            await jwtStrategyInstance.verifyUser(profile)
            expect(crypt.checkValue.calledOnce).to.be.true
            expect(crypt.checkValue.args[0][0]).deep.equals(mockUser.jwtSecureCode)
            expect(crypt.checkValue.args[0][1]).deep.equals(profile.jwtSecureCode)

        })
        it('should call the userRepository findOne method with payload id attribute', async () => {
            await jwtStrategyInstance.verifyUser(mockUser)
            const expectedArgument = { id: mockUser.id }
            expect(userRepository.findOne.args[0][0]).deep.equals(expectedArgument)
        })
        it('should return false when checkValue resolves false (jwtSecureCode mismatch)', async () => {
            crypt.checkValue.resolves(false)
            const result = await jwtStrategyInstance.verifyUser(profile)
            expect(result).to.equal(false)
        })
    })
    describe('generateJWT', () => {
        const hashSecureCode = 'hashSecureCode'
        beforeEach(() => {
            crypt.hashValue.resolves(hashSecureCode)
        })

        it('should call the crypt\'s hashValue ', async () => {

            await jwtStrategyInstance.generateJWT(mockUser, [])
            expect(crypt.hashValue.calledOnce).to.be.true
            expect(crypt.hashValue.args[0][0]).deep.equals(mockUser.jwtSecureCode)
        })
        it('should call the jwtHandler\'s sign ', async () => {
            const permissions = []
            await jwtStrategyInstance.generateJWT(mockUser, permissions)
            expect(jwtHandler.sign.calledOnce).to.be.true
            expect(jwtHandler.sign.args[0][0]).deep.equals({
                id: mockUser.id,
                email: mockUser.email,
                permissions: permissions,
                jwtSecureCode: hashSecureCode
            })
            expect(jwtHandler.sign.args[0][1]).deep.equals(jwtSecret)
            expect(jwtHandler.sign.args[0][2]).to.deep.equal({ expiresIn: '12h' })

        })
    })
    describe('getAuthCallBack', () => {
        const payload = { id: mockUser.id }
        const verifiedUser = { id: mockUser.id, permissions: [] }
        let verifyStub: SinonStub
        let result = async (_payload: any, _done: any) => { }
        let callbackFunction: SinonStub
        beforeEach(() => {
            verifyStub = sandbox.stub(jwtStrategyInstance, 'verifyUser').resolves(verifiedUser)
            callbackFunction = sandbox.stub()
            result = jwtStrategyInstance.getAuthCallBack()
        })

        it('should return a function ', async () => {
            expect(result).to.be.a('function')
        })

        describe('returnd function', () => {
            it('should call verifyUser with given payload', async () => {
                result(payload, () => { })
                expect(verifyStub.calledOnce).to.be.true
                expect(verifyStub.args[0][0]).deep.equals(payload)
            })
            it('should returns the callback function call used verifyusers return value as attribute', async () => {
                await result(payload, callbackFunction)
                expect(callbackFunction.args[0][1]).equal(verifiedUser)

            })
            it('should returns the callback function with error as attribute if error happened', async () => {
                const error = new Error('something went wrong')
                verifyStub.throws(error)
                await result(payload, callbackFunction)
                expect(callbackFunction.args[0][0]).equal(error)

            })
        })
    })
})