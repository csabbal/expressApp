import { PermissionModel } from '../entities/Permissions.schema'
import { UserModel } from '../entities/User.schema'
import { UserPermissionsModel } from '../entities/UserPermissions.schema'
import { PermissionRepository } from './Permission.repository'
import { UserRepository } from './User.repository'
import { UserPermissionsRepository } from './UserPermissions.repository'

export const userRepository = new UserRepository(UserModel)
export const permissionRepository = new PermissionRepository(PermissionModel)
export const userPermissionsRepository = new UserPermissionsRepository(UserPermissionsModel)
