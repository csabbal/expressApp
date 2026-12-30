import express from 'express'
import movieRouter from './movie'
import movieImageRouter from './movieImage'
import fileRouter from './file' // [INFRASTRUCTURE]
import { isDmsConfigured } from '../providers/dms/DmsClient'
import { resourcesHandler } from '@flowstory/node'
import { requireJwt } from '../providers/auth'
import swaggerUi from 'swagger-ui-express'
import { createSwaggerDocument, createSwaggerUiOptions } from './swagger'

//initiate the router
export const router = express.Router()

// add endpoint in order for swagger's working
router.use('/docs', swaggerUi.serve, swaggerUi.setup(createSwaggerDocument(), createSwaggerUiOptions()))

// [INFRASTRUCTURE] files are stored in the external DMS
if (isDmsConfigured) router.use('/file', fileRouter)

// [INFRASTRUCTURE] the databases this app opened and their status, for FlowStory
router.get('/flowstory/resources', requireJwt, resourcesHandler)

// ================================================================
// [BUSINESS] Register your domain routes here.
// When bootstrapping a new app: remove the movie import at the top and the line
// below, then add your own routes following the same pattern.
// ================================================================
if (isDmsConfigured) router.use('/movie/image', movieImageRouter) // [EXAMPLE]
router.use('/movie', movieRouter) // [EXAMPLE]

export default router
