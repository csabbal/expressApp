import express from 'express'
import session from 'express-session'
import { AuthController } from '../controllers/authController'
import { jwtSecret } from '../settings'
import { isGoogleConfigured, requireGoogleAuth, requireLocalAuth } from '../strategies'

// get the current router instance
const router = express.Router()

// passport's local login and logout need a session; nothing outside these routes does
router.use(session({ secret: jwtSecret, resave: false, saveUninitialized: false }))

// get the current authController instance
const authController = AuthController.getInstance()

/**
 * @swagger
 * /api/auth/local:
 *   post:
 *     summary: auth users
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       content:
 *         application/json:
 *          schema:
 *            type: object
 *            properties:
 *             username:
 *               type: string
 *               example: admin
 *             password:
 *               type: string
 *               example: admin
 *     responses:
 *       "200":
 *         description: the authentication was successful via local strategy 
 *         content:
 *          application/json:
 *           schema:
 *             type: object
 *             properties:
 *               token:
 *                 type: string
 *                 description: the token is to identify the user    
 */
router.post('/local', requireLocalAuth, authController.authCallback.bind(authController))

if (isGoogleConfigured) {
    router.get('/google', requireGoogleAuth)
    router.get('/google/callback', requireGoogleAuth, authController.authCallback.bind(authController))
}

/**
* @swagger
* /api/auth/logout:
*   post:
*     summary: logout
 *     tags: [Auth]
 *     security: []
*     responses:
*       200:
*         description: user logged out        
*/
router.post('/logout', authController.logout)


export default router
