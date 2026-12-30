import express from 'express'
import { MovieController } from '../controllers/movieController'
import { requireJwt, verifyPrivileges } from '../providers/auth'
import { singleFileUpload } from '../utils/upload/multer'

// The image of a movie is stored in the DMS, so these routes are only mounted when it is configured

// get the current router instance
const router = express.Router()

// get the current movie controller instance
const movieController = MovieController.getInstance()

/**
 * @swagger
 * /api/movie/image/{id}:
 *   post:
 *     summary: Upload (or replace) a movie's image
 *     tags: [Movie]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The id of the movie to attach the image to
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: the movie, with image set to the uploaded file's id
 *       400:
 *         description: no image file was provided
 */
router.post('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'write' }]),
    singleFileUpload('image'),
    movieController.uploadImage.bind(movieController)
)

/**
 * @swagger
 * /api/movie/image/{id}:
 *   get:
 *     summary: Download a movie's image, streamed from the DMS
 *     tags: [Movie]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The id of the movie whose image to retrieve
 *       - in: query
 *         name: quality
 *         schema:
 *           type: string
 *           enum: [low, high]
 *           default: high
 *         description: low returns the degraded copy (falls back to the original if none exists)
 *     responses:
 *       200:
 *         description: the image bytes
 *         content:
 *           image/*:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: movie not found, or the movie has no image
 */
router.get('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'movie', privilege: 'read' }]),
    movieController.downloadImage.bind(movieController)
)

export default router
