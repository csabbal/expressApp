import express from 'express'
import { ReviewController } from '../controllers/reviewController'
import { requireJwt, verifyPrivileges } from '../providers/auth'

// Mounted under /movie/:movieId/review; mergeParams passes the movieId on to this router

// get the current router instance
const router = express.Router({ mergeParams: true })

// get the current review controller instance
const reviewController = ReviewController.getInstance()

/**
 * @swagger
 * components:
 *   schemas:
 *     ReviewInput:
 *       type: object
 *       required: [rating, text]
 *       properties:
 *         rating:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *           example: 4
 *         text:
 *           type: string
 *           maxLength: 2000
 *           example: Worth watching twice.
 *     Review:
 *       allOf:
 *         - $ref: '#/components/schemas/ReviewInput'
 *         - type: object
 *           properties:
 *             id:
 *               type: string
 *               format: uuid
 *             movieId:
 *               type: string
 *               format: uuid
 *             userId:
 *               type: string
 *               description: the author
 *             createdAt:
 *               type: string
 *               format: date-time
 */

/**
 * @swagger
 * /api/movie/{movieId}/review:
 *   get:
 *     summary: List one page of the reviews of a movie, the newest first
 *     tags: [Review]
 *     parameters:
 *       - in: path
 *         name: movieId
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the movie
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *     responses:
 *       200:
 *         description: one page of the reviews
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Review'
 *                 totalCount:
 *                   type: integer
 *                   description: how many there are on all pages
 *       400:
 *         description: a value is missing or wrong
 *       404:
 *         description: movie not found
 */
router.get('/',
    requireJwt,
    verifyPrivileges([{ component: 'review', privilege: 'read' }]),
    reviewController.getAll.bind(reviewController)
)

/**
 * @swagger
 * /api/movie/{movieId}/review:
 *   post:
 *     summary: Review a movie as the caller
 *     tags: [Review]
 *     parameters:
 *       - in: path
 *         name: movieId
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the movie
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReviewInput'
 *     responses:
 *       201:
 *         description: the created review
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Review'
 *       400:
 *         description: a value is missing or wrong
 *       404:
 *         description: movie not found
 *       409:
 *         description: the caller has already reviewed this movie
 */
router.post('/',
    requireJwt,
    verifyPrivileges([{ component: 'review', privilege: 'write' }]),
    reviewController.create.bind(reviewController)
)

/**
 * @swagger
 * /api/movie/{movieId}/review/{reviewId}:
 *   delete:
 *     summary: Delete a review of the caller
 *     tags: [Review]
 *     parameters:
 *       - in: path
 *         name: movieId
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the movie
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the review
 *     responses:
 *       200:
 *         description: the deleted review
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Review'
 *       403:
 *         description: the caller is not the author
 *       404:
 *         description: review not found
 */
router.delete('/:reviewId',
    requireJwt,
    verifyPrivileges([{ component: 'review', privilege: 'write' }]),
    reviewController.delete.bind(reviewController)
)

export default router
