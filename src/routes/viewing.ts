import express from 'express'
import { ViewingController } from '../controllers/viewingController'
import { requireJwt, verifyPrivileges } from '../providers/auth'

// get the current router instance
const router = express.Router()

// get the current viewing controller instance
const viewingController = ViewingController.getInstance()

/**
 * @swagger
 * components:
 *   schemas:
 *     Viewing:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *         movieId:
 *           type: string
 *           format: uuid
 *         userId:
 *           type: string
 *         startedAt:
 *           type: string
 *           format: date-time
 *         endedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: empty while the viewing is open
 *     ViewingStart:
 *       type: object
 *       required: [movieId]
 *       properties:
 *         movieId:
 *           type: string
 *           format: uuid
 */

/**
 * @swagger
 * /api/viewing/start:
 *   post:
 *     summary: Start watching a movie, or continue the open viewing
 *     tags: [Viewing]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ViewingStart'
 *     responses:
 *       200:
 *         description: the open viewing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Viewing'
 *       400:
 *         description: a value is missing or wrong
 *       404:
 *         description: movie not found
 */
router.post('/start',
    requireJwt,
    verifyPrivileges([{ component: 'viewing', privilege: 'write' }]),
    viewingController.start.bind(viewingController)
)

/**
 * @swagger
 * /api/viewing/{id}/end:
 *   put:
 *     summary: End a viewing and count it on the movie
 *     tags: [Viewing]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the viewing
 *     responses:
 *       200:
 *         description: the ended viewing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Viewing'
 *       404:
 *         description: the caller has no such viewing
 *       409:
 *         description: the viewing has already ended
 */
router.put('/:id/end',
    requireJwt,
    verifyPrivileges([{ component: 'viewing', privilege: 'write' }]),
    viewingController.end.bind(viewingController)
)

/**
 * @swagger
 * /api/viewing/all:
 *   get:
 *     summary: List one page of the caller's viewings, the newest first
 *     tags: [Viewing]
 *     parameters:
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *     responses:
 *       200:
 *         description: one page of the viewings
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Viewing'
 *                 totalCount:
 *                   type: integer
 *                   description: how many there are on all pages
 *       400:
 *         description: a value is missing or wrong
 */
router.get('/all',
    requireJwt,
    verifyPrivileges([{ component: 'viewing', privilege: 'read' }]),
    viewingController.getAll.bind(viewingController)
)

/**
 * @swagger
 * /api/viewing/{id}:
 *   get:
 *     summary: Get one of the caller's viewings
 *     tags: [Viewing]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the viewing
 *     responses:
 *       200:
 *         description: the viewing
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Viewing'
 *       404:
 *         description: the caller has no such viewing
 */
router.get('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'viewing', privilege: 'read' }]),
    viewingController.getById.bind(viewingController)
)

export default router
