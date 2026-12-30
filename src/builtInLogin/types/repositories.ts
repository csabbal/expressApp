import { PermissionEntity } from '../../types/Permission'
import { IRepository } from '../../types/repositories'
import { UserPermissionsEntity } from './Permission'
import { UserEntity } from './User'

export interface IUserRepository<T extends UserEntity = UserEntity> extends IRepository<T> {}
export interface IPermissionRepository<T extends PermissionEntity = PermissionEntity> extends IRepository<T> {}
export interface IUserPermissionsRepository<
    T extends UserPermissionsEntity = UserPermissionsEntity
> extends IRepository<T> {}
