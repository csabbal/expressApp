import { createJwtOidcStrategy } from './jwtOidcStrategy'
import { TokenLogins } from './passport'

/**
 * Accepts the tokens of the external OAuth/IAM service, if it is configured. The app needs no user
 * database for them: id, email, name and permissions all come from the token.
 */
export function addExternalLogin(logins: TokenLogins) {
    const { OIDC_ISSUER: issuer, OIDC_AUDIENCE: audience } = process.env
    if (!issuer && !audience) return
    if (!issuer || !audience) throw new Error('OIDC_ISSUER and OIDC_AUDIENCE must be set together')
    logins.add('jwt-oidc', createJwtOidcStrategy(issuer, audience))
}
