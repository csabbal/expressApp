import { component, loggedMethod } from '@flowstory/node'
import express from 'express'
import { ReviewService } from '../services/reviewService'
import { AppRequest } from '../types/CustomExpress'
import { parsePagingParams } from '../utils/paging'
import { parseReviewInput } from '../utils/reviewInput'

/**
 * This class is about to provide all requests of the review related endpoints via review service
 */
@component({
    name: 'ReviewController',
    capability: 'reviews',
    description: 'Handles the requests about the reviews of a movie'
})
export class ReviewController {
    protected static _instance: ReviewController

    constructor(private reviewService: ReviewService) { }

    static getInstance(): ReviewController {
        if (!this._instance) {
            this._instance = new ReviewController(ReviewService.getInstance())
        }
        return this._instance
    }

    /**
     * getAll answers with one page of the reviews of the movie, and their totalCount
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one page of reviews')
    public async getAll(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            res.json(await this.reviewService.getAll(req.params.movieId, parsePagingParams(req.query)))
        } catch (e) {
            next(e)
        }
    }

    /**
     * create answers 201 with the review of the caller
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('creates the review of the caller')
    public async create(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const userId = (req as AppRequest).user.id
            const input = parseReviewInput(req.body)
            res.status(201).json(await this.reviewService.create(userId, req.params.movieId, input))
        } catch (e) {
            next(e)
        }
    }

    /**
     * delete answers with the deleted review
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('deletes a review of the caller')
    public async delete(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const userId = (req as AppRequest).user.id
            const { movieId, reviewId } = req.params
            res.json(await this.reviewService.delete(userId, movieId, reviewId))
        } catch (e) {
            next(e)
        }
    }
}
