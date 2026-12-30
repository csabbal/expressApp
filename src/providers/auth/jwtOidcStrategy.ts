import passportJwt, { ExtractJwt } from 'passport-jwt'
import jwksRsa from 'jwks-rsa'
import { logger, LoggerClass } from '../../utils/logger/logger'
import { AuthenticatedUser } from '../../types/Permission'

/**
 * Verifies access tokens issued by the ../oauth OIDC/IAM service and trusts the token's
 * id/email/name/permissions claims directly - no user or permission storage of our own is involved.
 */
export class JWTOidcStrategy {
    constructor(protected options: any, protected passport: any = passportJwt) { }

    async verifyUser(payload: any): Promise<AuthenticatedUser | false> {
        try {
            logger.debug('[jwt-oidc verify] ' + LoggerClass.objectToString(payload))
            if (!payload?.id) throw new Error('unauthorized')
            return {
                id: payload.id,
                email: payload.email,
                username: payload.name,
                permissions: payload.permissions ?? []
            }
        }
        catch (e) {
            logger.error('[jwt-oidc verify] error' + e.message)
            return false
        }
    }

    getAuthCallBack() {
        return async (payload: any, done: any) => {
            try {
                const user = await this.verifyUser(payload)
                return done(null, user)
            }
            catch (e) {
                logger.debug('[jwt-oidc] problem occured during the verification process')
                return done(e, false)
            }
        }
    }

    /**
     * return back the actual passport strategy
     * @returns {Strategy}
     */
    getStrategy(): any {
        return new this.passport.Strategy(this.options, this.getAuthCallBack())
    }
}

/**
 * Builds the strategy for the given service; its public keys are read from its JWKS endpoint
 * @param {string} issuer
 * @param {string} audience
 */
export function createJwtOidcStrategy(issuer: string, audience: string) {
    return new JWTOidcStrategy({
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        secretOrKeyProvider: jwksRsa.passportJwtSecret({
            cache: true,
            rateLimit: true,
            jwksRequestsPerMinute: 5,
            jwksUri: `${issuer}/jwks`,
        }),
        audience,
        issuer,
        algorithms: ['RS256'],
    }).getStrategy()
}
