import { NextFunction, Request, Response } from 'express'
import { AppRequest } from '../../types/CustomExpress'
import { Permission } from '../../types/Permission'

/**
 * Returns a middleware that lets the request through only if the user has every needed privilege.
 * It looks at the permissions on req.user, which the login filled in, and at nothing else.
 * @param {Permission[]} neededPrivileges
 */
export function verifyPrivileges(neededPrivileges: Permission[]) {
    return (req: Request, res: Response, next: NextFunction): void => {
        const { user } = req as AppRequest
        if (!user) throw new Error('forbidden')
        const permissions = user.permissions ?? []
        const isGranted = neededPrivileges.every(needed => permissions.some(
            it => [needed.component, 'all'].includes(it.component) && needed.privilege === it.privilege
        ))
        if (isGranted) {
            next()
        } else {
            res.status(403).json('forbidden')
        }
    }
}
