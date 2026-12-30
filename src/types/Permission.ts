import { IEntity } from "./repositories"

export interface Permission{
    component:string,
    privilege:string
}

export interface PermissionEntity extends IEntity{
    component:string,
    privilege:string
}

/**
 * The shape of req.user, whichever login the user came through. Each login has to fill in the
 * permissions, because verifyPrivileges looks at nothing else.
 */
export interface AuthenticatedUser {
    id: string
    email?: string
    username?: string
    permissions: PermissionEntity[]
}

export type PermissionEntityArray = PermissionEntity[]