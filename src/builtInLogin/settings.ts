import dotenv from 'dotenv'

dotenv.config()

const { JWT_SECRET } = process.env
if (!JWT_SECRET) throw new Error('JWT_SECRET must be set when BUILT_IN_LOGIN is true')

/** Signs the tokens of the built-in login. There is no default: a known secret would let anybody in. */
export const jwtSecret: string = JWT_SECRET
