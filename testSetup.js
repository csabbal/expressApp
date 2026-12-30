// Loaded by mocha before the specs. The specs get every setting from here, never from a .env file, so they give the same
// result on every machine. Nothing is contacted: a database connection is only opened when the application starts.
require('dotenv').config = () => ({ parsed: {} })

const database = name => ({
    [`${name}_DB_TYPE`]: 'mongo',
    [`${name}_DB_HOST`]: 'localhost',
    [`${name}_DB_PORT`]: '27017',
    [`${name}_DB_USERNAME`]: 'test',
    [`${name}_DB_PASSWORD`]: 'test',
    [`${name}_DB_DATABASE`]: name.toLowerCase()
})

Object.assign(process.env, {
    NODE_ENV: 'test',
    PORT: '8000',
    PROTOCOL: 'https',
    URL: 'localhost',
    LOG_LEVEL: 'error',
    GOOGLE_CLIENT_ID: 'test-client', // [BUILT-IN LOGIN]
    GOOGLE_CLIENT_SECRET: 'test-secret', // [BUILT-IN LOGIN]
    JWT_SECRET: 'test-jwt-secret', // [BUILT-IN LOGIN]
    ...database('AUTH'), // [BUILT-IN LOGIN]
    ...database('MOVIE'), // [EXAMPLE]
})
