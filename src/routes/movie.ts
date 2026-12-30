import express from 'express'
import { MovieController } from '../controllers/movieController'
import { requireJwt, verifyPrivileges } from '../providers/auth'

// get the current router instance
const router = express.Router()

// get the current movie controller instance
const movieController = MovieController.getInstance()

/**
 * @swagger
 * components:
 *   schemas:
 *     MovieInput:
 *       type: object
 *       required: [title, description, releaseDate, rating, genre, duration, director]
 *       properties:
 *         title:
 *           type: string
 *           maxLength: 200
 *           example: Inception
 *         description:
 *           type: string
 *           maxLength: 2000
 *           example: A thief steals secrets through dream-sharing technology.
 *         releaseDate:
 *           type: string
 *           format: date
 *           example: '2010-07-16'
 *         rating:
 *           type: number
 *           minimum: 0
 *           maximum: 10
 *           example: 8.8
 *         genre:
 *           type: string
 *           example: Science Fiction
 *         duration:
 *           type: string
 *           example: 148 min
 *         director:
 *           type: string
 *           example: Christopher Nolan
 *     Movie:
 *       allOf:
 *         - $ref: '#/components/schemas/MovieInput'
 *         - type: object
 *           properties:
 *             id:
 *               type: string
 *               format: uuid
 *             image:
 *               type: string
 *               nullable: true
 *               description: the id of the file in the DMS
 *             timesWatched:
 *               type: integer
 *               description: how many viewings were ended
 */

/**
 * @swagger
 * /api/movie/all:
 *   get:
 *     summary: List one page of the movies
 *     tags: [Movie]
 *     parameters:
 *       - $ref: '#/components/parameters/limit'
 *       - $ref: '#/components/parameters/offset'
 *       - in: query
 *         name: filter
 *         schema:
 *           type: string
 *         description: a text to search for in every field
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           example: '{"field":"title","direction":"asc"}'
 *         description: one field and its direction
 *     responses:
 *       200:
 *         description: one page of the movies
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Movie'
 *                 totalCount:
 *                   type: integer
 *                   description: how many there are on all pages
 *       400:
 *         description: a value is missing or wrong
 */
router.get('/all',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'read' }]),
    movieController.getAll.bind(movieController)
)

/**
 * @swagger
 * /api/movie/{id}:
 *   get:
 *     summary: Get one movie
 *     tags: [Movie]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the movie
 *     responses:
 *       200:
 *         description: the movie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       404:
 *         description: movie not found
 */
router.get('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'read' }]),
    movieController.getById.bind(movieController)
)

/**
 * @swagger
 * /api/movie:
 *   post:
 *     summary: Create a movie
 *     tags: [Movie]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MovieInput'
 *     responses:
 *       201:
 *         description: the created movie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: a value is missing or wrong
 */
router.post('/',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'write' }]),
    movieController.create.bind(movieController)
)

/**
 * @swagger
 * /api/movie/{id}:
 *   put:
 *     summary: Replace the fields of a movie
 *     tags: [Movie]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the movie
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/MovieInput'
 *     responses:
 *       200:
 *         description: the changed movie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       400:
 *         description: a value is missing or wrong
 *       404:
 *         description: movie not found
 */
router.put('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'write' }]),
    movieController.update.bind(movieController)
)

/**
 * @swagger
 * /api/movie/{id}:
 *   delete:
 *     summary: Delete a movie with its reviews and viewings
 *     tags: [Movie]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: the id of the movie
 *     responses:
 *       200:
 *         description: the deleted movie
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Movie'
 *       404:
 *         description: movie not found
 */
router.delete('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'write' }]),
    movieController.delete.bind(movieController)
)

export default router
