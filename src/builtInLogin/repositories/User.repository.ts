import { component, loggedMethod } from '@flowstory/node'
import { UserEntity } from "../types/User"
import { Repository } from "../../repositories/Repository"


/**
 * This class is to take care about the handling of users in the database
 */
@component({
    name: 'UserRepository',
    capability: 'accounts',
    description: 'Reads and writes the users'
})
export class UserRepository<T extends UserEntity = UserEntity> extends Repository<T> {
    @loggedMethod('finds the matching users, only id and name')
    async find(data?: Partial<T>): Promise<T[]> {
        return await this.model.find(data).select('id name')
    }
}
