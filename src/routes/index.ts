import express from 'express'
import movieRouter from './movie'
import fileRouter from './file' // [INFRASTRUCTURE]
import { resourcesHandler } from '@flowstory/node'
import { requireJwt } from '../providers/auth'
import swaggerUi from 'swagger-ui-express'
import { createSwaggerDocument, createSwaggerUiOptions } from './swagger'

//initiate the router
export const router = express.Router()

// add endpoint in order for swagger's working
router.use('/docs', swaggerUi.serve, swaggerUi.setup(createSwaggerDocument(), createSwaggerUiOptions()))

router.use('/file', fileRouter) // [INFRASTRUCTURE]

// [INFRASTRUCTURE] the databases this app opened and their status, for FlowStory
router.get('/flowstory/resources', requireJwt, resourcesHandler)

// ================================================================
// [BUSINESS] Register your domain routes here.
// When bootstrapping a new app: remove the movie import at the top and the line
// below, then add your own routes following the same pattern.
// ================================================================
router.use('/movie', movieRouter) // [EXAMPLE]

export default router
