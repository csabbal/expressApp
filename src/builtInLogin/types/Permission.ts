import { PermissionEntity } from '../../types/Permission'
import { UserEntity } from './User'

export interface UserPermissionsEntity {
    id: string
    userId: string
    permissions: PermissionEntity[]
}

export type GenerateJwt = (user: UserEntity, permissions: PermissionEntity[]) => Promise<string>
