import { dataSources, initDataSource } from './providers/data/index'
import fs from 'fs'
import express, { Application } from 'express'
import http from 'http'
import https from 'https'
import bodyParser from 'body-parser'
import cors from 'cors'
import dotenv from 'dotenv'
import router from './routes/index'
import { flowStoryMiddleware, initFlowStory, logger } from '@flowstory/node'
import { errorHandlerMiddleware } from './utils/error/Error'
import { addExternalLogin, addPassportToApp, tokenLogins } from './providers/auth'
import * as packageJson from '../package.json'

dotenv.config()
const { version } = packageJson
initFlowStory({
  app: 'express-app',
  description: 'Template of our REST APIs, with movies as the example',
  version,
  // every capability used in a @component has to be listed here
  capabilities: {
    movies: 'the movie catalog', // [EXAMPLE]
    reviews: 'what users write about a movie', // [EXAMPLE]
    viewings: 'who watches what, from start to end', // [EXAMPLE]
    'file-storage': 'uploading and downloading files',
    login: 'logging in with a password or Google', // [BUILT-IN LOGIN]
    accounts: 'signing up and listing users', // [BUILT-IN LOGIN]
    permissions: 'what each user may do' // [BUILT-IN LOGIN]
  },
  logDir: './logs',
  // `code` also covers jwtSecureCode and the code Google sends
  maskKeys: ['email', 'code', 'googleId']
})
const { PORT: appPort, PROTOCOL: appProtocol } = process.env

const options = {
  key: fs.readFileSync('keys/server.key'),
  cert: fs.readFileSync('keys/server.cert')
}

// init express application
const app: Application = express()
app.use(bodyParser.json())
app.use(cors())

// init the logins: the external one if it is configured, the built-in one if it is switched on
addPassportToApp(app)
addExternalLogin(tokenLogins)
if (process.env.BUILT_IN_LOGIN === 'true') { // [BUILT-IN LOGIN]
  const { addBuiltInLogin } = await import('./builtInLogin') // [BUILT-IN LOGIN]
  addBuiltInLogin(tokenLogins, router) // [BUILT-IN LOGIN]
} // [BUILT-IN LOGIN]
tokenLogins.assertAny()

// add the request ID and the access log
app.use(flowStoryMiddleware)

// add the routes
app.use('/api', router)

// add the global error handling
app.use(errorHandlerMiddleware)

// init the data source(s) - every database the app talks to is registered
// in providers/data/index.ts and connected here the same way, by name
for (const name of Object.keys(dataSources)) {
  await initDataSource(name)
}

// start the application
if (appProtocol == "http") {
  http.createServer(app).listen(appPort, () => {
    logger.info(`Server is running  at ${appProtocol}://localhost:${appPort}`)
  })
} else {
  https.createServer(options, app).listen(appPort, () => {
    logger.info(`Server is running  at ${appProtocol}://localhost:${appPort}`)
  })
}

export default app
