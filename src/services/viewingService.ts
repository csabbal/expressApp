import { component, info, loggedMethod } from '@flowstory/node'
import { v4 as uuidv4 } from 'uuid'
import { viewingRepository } from '../repositories'
import { IViewingRepository, PagedResult } from '../types/repositories'
import { ViewingEntity } from '../types/Viewing'
import { ConflictError, NotFoundError } from '../utils/error/Error'
import { isDuplicateKeyError } from '../utils/mongoErrors'
import { listFindOptions, PagingParams } from '../utils/paging'
import { MovieService } from './movieService'

/**
 * [EXAMPLE] A process with rules: a user starts and ends watching a movie. Viewings are private, so
 * every query contains the userId, and somebody else's viewing answers 404 like a missing one.
 */
@component({
    name: 'ViewingService',
    capability: 'viewings',
    description: 'Follows what the users watch'
})
export class ViewingService {
    protected static _instance: ViewingService
    constructor(protected viewingRepository: IViewingRepository, protected movieService: MovieService) { }

    /**
     * getInstance function provides that this class work as a singleton
     * @returns
    */
    static getInstance() {
        if (!this._instance) {
            this._instance = new ViewingService(viewingRepository, MovieService.getInstance())
        }
        return this._instance
    }

    /**
     * start method opens a viewing, or returns the one that is already open, so sending the request
     * twice does no harm. The unique index settles two starts at the same moment.
     * @param {string} userId
     * @param {string} movieId
     * @returns {ViewingEntity}
    */
    @loggedMethod('starts a viewing, or continues the open one')
    public async start(userId: string, movieId: string): Promise<ViewingEntity> {
        await this.movieService.getById(movieId)
        const open = { userId, movieId, endedAt: null }
        const existing = await this.viewingRepository.findOne(open)
        if (existing) {
            info('already open')
            return this.toView(existing)
        }
        try {
            return this.toView(await this.viewingRepository.create({ ...open, id: uuidv4(), startedAt: new Date() }))
        } catch (e) {
            const winner = isDuplicateKeyError(e) ? await this.viewingRepository.findOne(open) : null
            if (!winner) throw e
            return this.toView(winner)
        }
    }

    /**
     * end method closes an open viewing and counts it on the movie. The state is part of the query, so
     * of two requests at the same moment only one closes it, and it is counted once.
     * @param {string} userId
     * @param {string} id
     * @returns {ViewingEntity}
    */
    @loggedMethod('ends a viewing and counts it on the movie')
    public async end(userId: string, id: string): Promise<ViewingEntity> {
        const ended = await this.viewingRepository.updateOne({ id, userId, endedAt: null }, { endedAt: new Date() })
        if (!ended) {
            await this.getById(userId, id)
            throw new ConflictError(`viewing has already ended: ${id}`, 'viewing has already ended')
        }
        await this.movieService.countWatched(ended.movieId)
        return this.toView(ended)
    }

    /**
     * getAll method returns one page of the user's own viewings, the newest first
     * @param {string} userId
     * @param {PagingParams} paging
     * @returns {PagedResult<ViewingEntity>}
    */
    @loggedMethod('lists one page of the viewings of a user')
    public async getAll(userId: string, paging: PagingParams): Promise<PagedResult<ViewingEntity>> {
        const options = listFindOptions<ViewingEntity>({ ...paging, sort: { field: 'startedAt', direction: 'desc' } })
        const [viewings, totalCount] = await Promise.all([
            this.viewingRepository.findWithParams(options, { userId }),
            this.viewingRepository.count({ userId })
        ])
        return { items: viewings.map(viewing => this.toView(viewing)), totalCount }
    }

    /**
     * getById method returns one of the user's own viewings
     * @param {string} userId
     * @param {string} id
     * @returns {ViewingEntity}
    */
    @loggedMethod('loads one viewing of a user')
    public async getById(userId: string, id: string): Promise<ViewingEntity> {
        const viewing = await this.viewingRepository.findOne({ id, userId })
        if (!viewing) throw new NotFoundError(`viewing not found: ${id}`, 'viewing not found')
        return this.toView(viewing)
    }

    /**
     * toView method picks the public fields one by one, see MovieService
     * @param {ViewingEntity} viewing
     * @returns {ViewingEntity}
    */
    private toView(viewing: ViewingEntity): ViewingEntity {
        return {
            id: viewing.id,
            movieId: viewing.movieId,
            userId: viewing.userId,
            startedAt: viewing.startedAt,
            endedAt: viewing.endedAt ?? null
        }
    }
}
