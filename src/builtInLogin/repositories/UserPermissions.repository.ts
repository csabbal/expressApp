import { component } from '@flowstory/node'
import { UserPermissionsEntity } from "../types/Permission"
import { Repository } from "../../repositories/Repository"


/**
 * This class is to take care about the handling of user permissions in the database
 */
@component({
    name: 'UserPermissionsRepository',
    capability: 'permissions',
    description: 'Reads and writes what each user may do'
})
export class UserPermissionsRepository<T extends UserPermissionsEntity = UserPermissionsEntity> extends Repository<T> {}

