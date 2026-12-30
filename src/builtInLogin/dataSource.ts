import dotenv from 'dotenv'
import { registerDataSource } from '../providers/data'

dotenv.config()

/**
 * The auth database holds the users and their permissions. It is registered here and not in
 * providers/data, so an application without the built-in login needs neither the database nor
 * its settings. The entities of this folder import the connection from here.
 */
export const authConnection = registerDataSource('auth', {
    type: process.env.AUTH_DB_TYPE,
    host: process.env.AUTH_DB_HOST,
    port: process.env.AUTH_DB_PORT,
    user: process.env.AUTH_DB_USERNAME,
    password: process.env.AUTH_DB_PASSWORD,
    database: process.env.AUTH_DB_DATABASE
}).getConnection()
