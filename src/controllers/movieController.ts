import { component, loggedMethod } from '@flowstory/node'
import express from 'express'
import { MovieService } from '../services/movieService'
import { AppRequest } from '../types/CustomExpress'
import { BadRequestError } from '../utils/error/Error'
import { parseMovieInput, parseMovieListParams } from '../utils/movieInput'

/**
 * This class is about to provide all requests of the movie related endpoints via movie service
 */
@component({
    name: 'MovieController',
    capability: 'movies',
    description: 'Handles the requests about movies'
})
export class MovieController {
    protected static _instance: MovieController

    constructor(private movieService: MovieService) { }

    static getInstance(): MovieController {
        if (!this._instance) {
            this._instance = new MovieController(MovieService.getInstance())
        }
        return this._instance
    }

    /**
     * getAll answers with one page of movies and the totalCount, selected by limit, offset, filter and sort
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one page of movies')
    public async getAll(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            res.json(await this.movieService.getAll(parseMovieListParams(req.query)))
        } catch (e) {
            next(e)
        }
    }

    /**
     * getById answers with the movie of the path
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one movie')
    public async getById(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            res.json(await this.movieService.getById(req.params.id))
        } catch (e) {
            next(e)
        }
    }

    /**
     * create answers 201 with the created movie
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('creates a movie from the validated body')
    public async create(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            res.status(201).json(await this.movieService.create(parseMovieInput(req.body)))
        } catch (e) {
            next(e)
        }
    }

    /**
     * update answers with the changed movie
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('changes the movie of the path')
    public async update(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            res.json(await this.movieService.update(req.params.id, parseMovieInput(req.body)))
        } catch (e) {
            next(e)
        }
    }

    /**
     * delete answers with the deleted movie
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('deletes the movie of the path')
    public async delete(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            res.json(await this.movieService.delete(req.params.id))
        } catch (e) {
            next(e)
        }
    }

    /**
     * uploadImage stores the file taken from multer and answers with the movie
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('stores the image of a movie')
    public async uploadImage(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            if (!req.file) throw new BadRequestError('image file is required')
            const uploadedBy = (req as AppRequest).user.id
            const authorizationHeader = req.headers.authorization as string
            res.json(await this.movieService.uploadImage(req.params.id, req.file, uploadedBy, authorizationHeader))
        } catch (e) {
            next(e)
        }
    }

    /**
     * downloadImage streams the image of the movie from the DMS
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('streams the image of a movie')
    public async downloadImage(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const quality = req.query.quality === 'low' ? 'low' : 'high'
            const authorizationHeader = req.headers.authorization as string
            const target = await this.movieService.downloadImage(req.params.id, quality, authorizationHeader)
            res.type(target.mimeType)
            target.stream.on('error', (err) => next(err))
            target.stream.pipe(res)
        } catch (e) {
            next(e)
        }
    }
}
