import express from 'express'
import { MovieService } from '../services/movieService'
import { listRequestParams, MovieEntity } from '../types/Movie'
import { component, describe, info, loggedMethod } from '@flowstory/node'
import _ from 'lodash'
import { BadRequestError } from '../utils/error/Error'
import { AppRequest } from '../types/CustomExpress'

/**
 * This class is about to provides all requests of the user related endpoints via user service 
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
     * This controller method has only one task is to call movieService getAllMovies function
     * in order for fetching all movies form the movie repository
     * @param {Request} req 
     * @param {Response} res 
     * @param {NextFunction} next 
     */
    @loggedMethod('answers with all movies')
    public async getAllMovies(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const movies: MovieEntity[] = await this.movieService.getAllMovies()
            res.json(movies)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method is about to call movieService getMovies function with paramaters taken as querystring
     * but before that it perform all of validations what it makes sens on the querystring paramaters
     * @param {Request} req 
     * @param {Response} res 
     * @param {NextFunction} next 
     */
    @loggedMethod('answers with the movies matching the query')
    public async getMovies(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const params = req.query as unknown as listRequestParams
            // if the sort is not an array, then convert it to an array
            if (params.sort && !Array.isArray(params.sort)) {
                params.sort = [params.sort]
            }
            info('params ' + describe(params))
            // checking the querystring paramaters
            if (_.isNaN(params.limit)) throw new BadRequestError('limit is not a number')
            if (_.isNaN(params.offset)) throw new BadRequestError('offset is not a number')
            if (!_.isArray(params.sort)) throw new BadRequestError('sort is not an array')

            // calling the movieService getMovies function with the querystring paramaters
            const movies: MovieEntity[] = await this.movieService.getMovies(params)
            res.json(movies)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method is about to call movieService getMoviesPagecount with paramaters taken as querystring
     * to get the total number of pages of the potential records based on the query
     * @param {Request} req 
     * @param {Response} res 
     * @param {NextFunction} next 
     */
    @loggedMethod('answers with the number of pages')
    public async getMoviesPageCount(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const params = req.query as unknown as listRequestParams
            // if the sort is not an array, then convert it to an array
            if (params.sort && !Array.isArray(params.sort)) {
                params.sort = [params.sort]
            }
            info('params ' + describe(params))
            // checking the querystring paramaters
            if (_.isNaN(params.limit)) throw new BadRequestError('limit is not a number')
            if (!_.isArray(params?.sort || [])) throw new BadRequestError('sort is not an array')

            // calling the movieService getMovies function with the querystring paramaters
            const moviesPageCount: number = await this.movieService.getMoviesPageCount(params)
            res.json(moviesPageCount)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method is about to call movieService getMovieById function with id param
     * but before that it perform all of validations what it makes sens on the querystring paramaters
     * @param {Request} req 
     * @param {Response} res 
     * @param {NextFunction} next 
     */
    @loggedMethod('answers with one movie')
    public async getMovieById(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const { id } = req.params
            const movie: MovieEntity | null = await this.movieService.getMovieById(id)
            res.json(movie)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method is about to call movieService updateMovie function with id param and the request body
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('changes a movie from the body')
    public async updateMovie(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const { id } = req.params
            const movie: MovieEntity | null = await this.movieService.updateMovie(id, req.body)
            res.json(movie)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method is about to call movieService createMovie function with the request body
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('creates a movie from the body')
    public async createMovie(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const movie: MovieEntity = await this.movieService.createMovie(req.body)
            res.status(201).json(movie)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method is about to call movieService uploadImage function with id param and the uploaded file
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('stores the image of a movie')
    public async uploadImage(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const { id } = req.params
            if (!req.file) throw new BadRequestError('image file is required')
            const userId = (req as AppRequest).user.id
            const authorizationHeader = req.headers.authorization as string
            const movie = await this.movieService.uploadImage(id, req.file, userId, authorizationHeader)
            res.json(movie)
        } catch (e) {
            next(e)
        }
    }

    /**
     * This controller method streams a movie's image bytes, resolved via movieService
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('streams the image of a movie')
    public async downloadImage(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const { id } = req.params
            const quality = req.query.quality === 'low' ? 'low' : 'high'
            const authorizationHeader = req.headers.authorization as string
            const target = await this.movieService.downloadImage(id, quality, authorizationHeader)
            res.type(target.mimeType)
            target.stream.on('error', (err) => next(err))
            target.stream.pipe(res)
        } catch (e) {
            next(e)
        }
    }
}