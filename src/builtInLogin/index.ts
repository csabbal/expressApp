import { Router } from 'express'
import { TokenLogins } from '../providers/auth'
import authRouter from './routes/auth'
import signupRouter from './routes/signup'
import userRouter from './routes/user'
import jwtStrategy from './strategies/jwtStrategy'

/**
 * The built-in login: local and Google login, signup, and the users with their permissions in the
 * auth database. src/index.ts imports it only when BUILT_IN_LOGIN is true, and nothing else imports
 * from this folder, so an app that uses only the external login can delete it.
 */
export function addBuiltInLogin(logins: TokenLogins, router: Router) {
    logins.add('jwt', jwtStrategy)
    router.use('/auth', authRouter)
    router.use('/signup', signupRouter)
    router.use('/user', userRouter)
}
