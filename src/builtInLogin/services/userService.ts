import { UserEntity } from "../types/User"
import { component, loggedMethod } from '@flowstory/node'
import { userRepository } from "../repositories"
import { IUserRepository } from "../types/repositories"

@component({
    name: 'UserService',
    capability: 'accounts',
    description: 'Reads the users'
})
export class UserService {
    protected static _instance: UserService
    constructor(protected userRepository:IUserRepository){}

    /**
     * getInstance function provides that this class work as a singleton
     * @returns 
     */
    static getInstance() {
        if (!this._instance) {
            this._instance = new UserService(userRepository)
        }
        return this._instance
    }
    /**
     * getAllUsers method lists every user, with only the fields that others may see
     * @returns {Pick<UserEntity, 'id' | 'name'>[]}
     */
    @loggedMethod('lists all users')
    public async getAllUsers(): Promise<Pick<UserEntity, 'id' | 'name'>[]> {
        const users = await this.userRepository.find()
        return users.map(({ id, name }) => ({ id, name }))
    }
}
