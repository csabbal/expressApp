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
        describe('userRepository find', () => {
            it('should be called in order to list all users', async () => {
                await userServiceInstance.getAllUsers()
                expect(userRepository.find.calledOnce).to.be.true
            })
        })

    })
})