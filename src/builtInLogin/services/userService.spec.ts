import { expect } from 'chai'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { UserService } from './userService'
import { UserRepository } from '../repositories/User.repository'

let sandbox: SinonSandbox

describe('UserService', () => {
    let userServiceInstance: UserService
    let userRepository: { find: SinonStub }
    beforeEach(() => {
        sandbox = sinon.createSandbox()
        userRepository = { find: sandbox.stub().resolves() } as any
    })
    afterEach(() => {
        sandbox.restore()
    })

    describe('getInstance', () => {
        it('should return with instance', () => {
            const instance = UserService.getInstance()
            expect(instance).deep.equal((UserService as any)._instance)
        })
    })

    describe('getAllUsers', () => {
        beforeEach(() => {
            userServiceInstance = new UserService(userRepository as unknown as UserRepository)
        })
        it('should send only the id and the name of every user', async () => {
            userRepository.find.resolves([{ _id: 'internal', id: '1', name: 'jdoe', email: 'jdoe@example.com' }])
            expect(await userServiceInstance.getAllUsers()).to.deep.equal([{ id: '1', name: 'jdoe' }])
        })
    })
})
