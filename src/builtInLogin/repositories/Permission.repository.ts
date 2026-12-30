import { component } from '@flowstory/node'
import { PermissionEntity } from '../../types/Permission'
import { Repository } from "../../repositories/Repository"


/**
 * This class is to take care about the handling of permissions in the database
 */
@component({
    name: 'PermissionRepository',
    capability: 'permissions',
    description: 'Reads and writes the permission catalog'
})
export class PermissionRepository<T extends PermissionEntity = PermissionEntity> extends Repository<T> {}


