import { Application, NextFunction, Request, Response } from 'express'
import passport from 'passport'

/**
 * The ways a request can prove who the user is. Every login adds its own token strategy, and the
 * routes only see requireJwt, so a route never knows how the user logged in.
 */
export class TokenLogins {
    protected names: string[] = []

    constructor(protected passport: passport.PassportStatic) { }

    /**
     * Accepts the tokens of one more login
     * @param {string} name the name passport knows the strategy by
     * @param {passport.Strategy} strategy
     */
    add(name: string, strategy: passport.Strategy) {
        this.passport.use(name, strategy)
        this.names.push(name)
    }

    /**
     * Stops the start of an application that could not let anybody in
     */
    assertAny() {
        if (this.names.length === 0) {
            const options = [
                'OIDC_ISSUER and OIDC_AUDIENCE for the external login',
                'BUILT_IN_LOGIN=true for the built-in one' // [BUILT-IN LOGIN]
            ]
            throw new Error(`no login is configured: set ${options.join(', or ')}`)
        }
    }

    /**
     * Middleware that lets a request through if one of the logins accepts its token. The logins are
     * looked up at every request, because the built-in one is added after the routes were loaded.
     */
    requireJwt = (req: Request, res: Response, next: NextFunction) => {
        this.passport.authenticate(this.names, { session: false })(req, res, next)
    }
}

export const tokenLogins = new TokenLogins(passport)
export const requireJwt = tokenLogins.requireJwt

export function addPassportToApp(app: Application) {
    app.use(passport.initialize())
}

export default passport
