import passport from 'passport-google-oauth20'
import AuthStrategy from './authStrategy'
import {userRepository}  from '../repositories'
import dotenv from 'dotenv'
dotenv.config()

/**
 * This class is descentor of authstrategy class, is to perform the Google authentication
 */
export class CustomGoogleStrategy extends AuthStrategy {}

/** Google login is only offered when the app is registered at Google */
export const isGoogleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

export function createGoogleStrategy() {
  return new CustomGoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `${process.env.PROTOCOL}://${process.env.URL}:${process.env.PORT}/api/auth/google/callback`,
    proxy: true
  }, userRepository, passport).getStrategy()
}
