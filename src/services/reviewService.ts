import { component, loggedMethod } from '@flowstory/node'
import { v4 as uuidv4 } from 'uuid'
import { reviewRepository } from '../repositories'
import { IReviewRepository, PagedResult } from '../types/repositories'
import { ReviewEntity, ReviewInput } from '../types/Review'
import { ConflictError, ForbiddenError, NotFoundError } from '../utils/error/Error'
import { isDuplicateKeyError } from '../utils/mongoErrors'
import { listFindOptions, PagingParams } from '../utils/paging'
import { MovieService } from './movieService'

/**
 * [EXAMPLE] A resource that belongs to another one (the movie) and to a user (the author). Everybody
 * may read it, only its author may delete it.
 */
@component({
    name: 'ReviewService',
    capability: 'reviews',
    description: 'Manages the reviews of the movies'
})
export class ReviewService {
    protected static _instance: ReviewService
    constructor(protected reviewRepository: IReviewRepository, protected movieService: MovieService) { }

    /**
     * getInstance function provides that this class work as a singleton
     * @returns
    */
    static getInstance() {
        if (!this._instance) {
            this._instance = new ReviewService(reviewRepository, MovieService.getInstance())
        }
        return this._instance
    }

    /**
     * getAll method returns one page of the reviews of a movie, the newest first
     * @param {string} movieId
     * @param {PagingParams} paging
     * @returns {PagedResult<ReviewEntity>}
    */
    @loggedMethod('lists one page of the reviews of a movie')
    public async getAll(movieId: string, paging: PagingParams): Promise<PagedResult<ReviewEntity>> {
        await this.movieService.getById(movieId)
        const options = listFindOptions<ReviewEntity>({ ...paging, sort: { field: 'createdAt', direction: 'desc' } })
        const [reviews, totalCount] = await Promise.all([
            this.reviewRepository.findWithParams(options, { movieId }),
            this.reviewRepository.count({ movieId })
        ])
        return { items: reviews.map(review => this.toView(review)), totalCount }
    }

    /**
     * create method adds the review of a user. A second one for the same movie answers 409; the unique
     * index decides it, so two requests at the same moment can not both succeed.
     * @param {string} userId the author
     * @param {string} movieId
     * @param {ReviewInput} input the validated fields
     * @returns {ReviewEntity}
    */
    @loggedMethod('adds the review of a user')
    public async create(userId: string, movieId: string, input: ReviewInput): Promise<ReviewEntity> {
        await this.movieService.getById(movieId)
        try {
            return this.toView(await this.reviewRepository.create({
                ...input, id: uuidv4(), movieId, userId, createdAt: new Date()
            }))
        } catch (e) {
            if (!isDuplicateKeyError(e)) throw e
            throw new ConflictError(
                `user ${userId} already reviewed movie ${movieId}`, 'you have already reviewed this movie'
            )
        }
    }

    /**
     * delete method removes a review. Reviews are public, so somebody else's answers 403 and not 404.
     * @param {string} userId the caller
     * @param {string} movieId
     * @param {string} id
     * @returns {ReviewEntity} the deleted review
    */
    @loggedMethod('deletes the review of its author')
    public async delete(userId: string, movieId: string, id: string): Promise<ReviewEntity> {
        const review = await this.reviewRepository.findOne({ id, movieId })
        if (!review) throw new NotFoundError(`review not found: ${id}`, 'review not found')
        if (review.userId !== userId) {
            throw new ForbiddenError(
                `user ${userId} is not the author of review ${id}`, 'only the author can delete a review'
            )
        }
        await this.reviewRepository.deleteOne({ id })
        return this.toView(review)
    }

    /**
     * toView method picks the public fields one by one, see MovieService
     * @param {ReviewEntity} review
     * @returns {ReviewEntity}
    */
    private toView(review: ReviewEntity): ReviewEntity {
        return {
            id: review.id,
            movieId: review.movieId,
            userId: review.userId,
            rating: review.rating,
            text: review.text,
            createdAt: review.createdAt
        }
    }
}
