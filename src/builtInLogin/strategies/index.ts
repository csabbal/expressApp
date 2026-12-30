import passport from 'passport'
import { createGoogleStrategy, isGoogleConfigured } from './googleStrategy'
import localStrategy from './localStrategy'

passport.use('local', localStrategy)
if (isGoogleConfigured) passport.use('google', createGoogleStrategy())

passport.serializeUser((user, done) => done(null, user))
passport.deserializeUser((user, done) => done(null, user))

export { isGoogleConfigured }
export const requireLocalAuth = passport.authenticate('local', {})
export const requireGoogleAuth = passport.authenticate('google', { scope: ['profile', 'email'], session: false })
