import jwt from 'jsonwebtoken'
import passport, { ExtractJwt, VerifiedCallback } from 'passport-jwt'
import { userPermissionsRepository, userRepository } from '../repositories/index'
import { IUserPermissionsRepository, IUserRepository } from '../types/repositories'
import { AuthenticatedUser, PermissionEntity } from '../../types/Permission'
import { UserEntity } from '../types/User'
import crypt from '../utils/Crypt'
import { logger } from '../../utils/logger/logger'
import { jwtSecret } from '../settings'
import AuthStrategy from './authStrategy'

/** How long a login lasts. It is checked against the issue time too, so tokens without an end date stop working. */
const TOKEN_LIFETIME = '12h'

export class JWTStrategy extends AuthStrategy {
    constructor(
        protected options: any,
        protected userRepository: IUserRepository,
        protected userPermissionsRepository: IUserPermissionsRepository,
        protected passport: any = passport,
        protected jwtHandler: any,
        protected crypt: any,
        protected jwtSecret: string
    ) {
        super(options, userRepository, passport)
    }

    /**
     * This function is to validate the taken payload in more steps
     * 1. step: checking the payload 
     * 2. step: checking the user exists or not based on the id
     * 3. step: checking the given jwtSecureCode is the same what belongs to the user
     * 4. step: reading the current permissions of the user, so a change works before the token ends
     * @param payload given data
     * @returns returns of the verifiedCallback function
     */
    async verifyUser(payload: any): Promise<AuthenticatedUser | false> {
        try {
            logger.debug('[jwt verify] user ' + payload?.id)
            if (!payload?.id || !payload?.jwtSecureCode) throw new Error('unauthorized')

            const user = await this.userRepository.findOne({ id: payload.id })
            if (!user) throw new Error('unauthorized')

            const isMatch = await this.crypt.checkValue(user.jwtSecureCode, payload.jwtSecureCode)
            if (!isMatch) throw new Error('unauthorized')

            const userPermissions = await this.userPermissionsRepository.findOne({ userId: user.id })
            return {
                id: user.id,
                email: user.email,
                username: user.name,
                permissions: userPermissions?.permissions ?? []
            }
        }
        catch (e) {
            logger.error('[jwt verify] error' + e.message)
            return false
        }
    }

    /**
     * This function is about to generate json web token
     * (with this token the application is able to indentify the user who sent the request)
     * 
     * @param {UserEntity }user 
     * @param {PermsiisionEntity} permissions 
     * @param {String} jwtSecret 
     * @returns 
     */
    async generateJWT(user: UserEntity, permissions: PermissionEntity[]) {
        const jwtData = {
            id: user.id,
            email: user.email,
            permissions: permissions,
            jwtSecureCode: await this.crypt.hashValue(user.jwtSecureCode)
        }
        return this.jwtHandler.sign(jwtData, this.jwtSecret, { expiresIn: TOKEN_LIFETIME })
    }

    /**
     * The callback function what can be called when a given authentication is finished and it returned profile data
     * This function call the auth strategy callback function which sets the new user or handlex the error occured
     * @returns void
     */
    getAuthCallBack() {
        /**
         * This function is able to identify the user with the verifyUser function
         * if the verification was succesful it call the verifedCallback function to handle the user
         * otherwise it hanlde the error occured
         * 
         * @param payload given data
         * @param {VerifiedCallback} done callback which will be called after the checking user
         * @returns returns of the verifiedCallback function
         */
        return async (payload: any, done: VerifiedCallback) => {
            try {
                const user = await this.verifyUser(payload)
                return done(null, user)
            }
            catch (e) {
                logger.debug('[auth] problem occured during the verification process')
                return done(e, false)

            }
        }
    }
}

const options = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: jwtSecret,
    algorithms: ['HS256'],
    jsonWebTokenOptions: { maxAge: TOKEN_LIFETIME }
}

export const jwtStrategyInstance = new JWTStrategy(
    options,
    userRepository,
    userPermissionsRepository,
    passport,
    jwt,
    crypt,
    jwtSecret
)
export default jwtStrategyInstance.getStrategy()

