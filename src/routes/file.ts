import express from 'express'
import { FileController } from '../controllers/fileController'
import { requireJwt, verifyPrivileges } from '../providers/auth'
import { singleFileUpload, multipleFileUpload } from '../utils/upload/multer'

// get the current router instance
const router = express.Router()

// get the current file controller instance
const fileController = FileController.getInstance()

/**
 * @swagger
 * /api/file:
 *   post:
 *     summary: Upload a new file
 *     tags: [File]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: the stored file's metadata
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 originalName:
 *                   type: string
 *                 mimeType:
 *                   type: string
 *                 size:
 *                   type: number
 *                 isImage:
 *                   type: boolean
 *                 category:
 *                   type: string
 *                   nullable: true
 *       400:
 *         description: no file was provided, or the file exceeds the size limit
 */
router.post('/',
    requireJwt,
    verifyPrivileges([{ component: 'file', privilege: 'write' }]),
    singleFileUpload('file'),
    fileController.uploadFile.bind(fileController)
)

/**
 * @swagger
 * /api/file/multiple:
 *   post:
 *     summary: Upload multiple files at once
 *     tags: [File]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       201:
 *         description: the stored files' metadata, in the same order they were uploaded
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   originalName:
 *                     type: string
 *                   mimeType:
 *                     type: string
 *                   size:
 *                     type: number
 *                   isImage:
 *                     type: boolean
 *                   category:
 *                     type: string
 *                     nullable: true
 *       400:
 *         description: >
 *           no files were provided, too many files were provided (default limit 10, see
 *           FILE_UPLOAD_MAX_COUNT), or one of the files exceeds the size limit
 */
router.post('/multiple',
    requireJwt,
    verifyPrivileges([{ component: 'file', privilege: 'write' }]),
    multipleFileUpload('files'),
    fileController.uploadFiles.bind(fileController)
)

/**
 * @swagger
 * /api/file/all:
 *   get:
 *     summary: Retrieve a page of uploaded files
 *     description: >
 *       Returns the file metadata records between offset and offset + limit, in the order DMS lists
 *       them, together with totalCount, the number of all matching records. Without limit every
 *       record from offset on is returned.
 *     tags: [File]
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: filter the list to files uploaded under this category
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 0
 *           example: 20
 *         description: The maximum number of records to return, all of them when omitted or 0
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           example: 0
 *         description: The number of records to skip before starting to collect the result set
 *     responses:
 *       200:
 *         description: a page of file metadata records and the number of all matching records
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 items:
 *                   type: array
 *                   items:
 *                     type: object
 *                 totalCount:
 *                   type: integer
 *                   example: 42
 *       400:
 *         description: limit or offset is not a non-negative integer
 */
router.get('/all',
    requireJwt,
    verifyPrivileges([{ component: 'file', privilege: 'read' }]),
    fileController.getAllFiles.bind(fileController)
)

/**
 * @swagger
 * /api/file/{id}:
 *   get:
 *     summary: Retrieve a file's metadata
 *     tags: [File]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: the file's metadata
 *       404:
 *         description: file not found
 */
router.get('/:id',
    requireJwt,
    verifyPrivileges([{ component: 'file', privilege: 'read' }]),
    fileController.getFileById.bind(fileController)
)

/**
 * @swagger
 * /api/file/{id}/download:
 *   get:
 *     summary: Download a file's bytes, streamed from disk
 *     tags: [File]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: quality
 *         schema:
 *           type: string
 *           enum: [low, high]
 *           default: high
 *         description: low returns the degraded copy (falls back to the original if none exists)
 *     responses:
 *       200:
 *         description: the file's bytes
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: file not found
 */
router.get('/:id/download',
    requireJwt,
    verifyPrivileges([{ component: 'file', privilege: 'read' }]),
    fileController.downloadFile.bind(fileController)
)

export default router
