import { component, info, loggedMethod } from '@flowstory/node'
import { v4 as uuidv4 } from 'uuid'
import { movieRepository, reviewRepository, viewingRepository } from '../repositories'
import { MovieEntity, MovieInput } from '../types/Movie'
import { IMovieRepository, IReviewRepository, IViewingRepository, PagedResult } from '../types/repositories'
import { NotFoundError } from '../utils/error/Error'
import { listFindOptions, ListParams } from '../utils/paging'
import { DownloadTarget, FileService } from './fileService'

/**
 * [EXAMPLE] The normal case: list, read, create, change and delete one kind of thing.
 *
 * It deletes reviews and viewings through their repositories. Their services already use this one,
 * and two services that need each other could not be created.
 */
@component({
    name: 'MovieService',
    capability: 'movies',
    description: 'Manages the movie catalog'
})
export class MovieService {
    protected static _instance: MovieService
    constructor(
        protected movieRepository: IMovieRepository,
        protected reviewRepository: IReviewRepository,
        protected viewingRepository: IViewingRepository,
        protected fileService: FileService
    ) { }

    /**
     * getInstance function provides that this class work as a singleton
     * @returns
    */
    static getInstance() {
        if (!this._instance) {
            this._instance = new MovieService(
                movieRepository, reviewRepository, viewingRepository, FileService.getInstance()
            )
        }
        return this._instance
    }

    /**
     * getAll method returns one page of the movies that contain the filter, and how many there are
     * on all pages
     * @param {ListParams<MovieEntity>} params
     * @returns {PagedResult<MovieEntity>}
    */
    @loggedMethod('lists one page of the matching movies')
    public async getAll(params: ListParams<MovieEntity>): Promise<PagedResult<MovieEntity>> {
        const options = listFindOptions(params)
        const [movies, totalCount] = await Promise.all([
            this.movieRepository.findWithParams(options),
            this.movieRepository.countWithParams(options)
        ])
        return { items: movies.map(movie => this.toView(movie)), totalCount }
    }

    /**
     * getById method returns one movie, or answers 404. The other services use it too, to make sure
     * that a movie exists.
     * @param {string} id
     * @returns {MovieEntity}
    */
    @loggedMethod('loads one movie')
    public async getById(id: string): Promise<MovieEntity> {
        return this.toView(this.existing(await this.movieRepository.findOne({ id }), id))
    }

    /**
     * create method adds a movie to the catalog
     * @param {MovieInput} input the validated fields
     * @returns {MovieEntity}
    */
    @loggedMethod('adds a movie')
    public async create(input: MovieInput): Promise<MovieEntity> {
        return this.toView(await this.movieRepository.create({
            ...input, id: uuidv4(), image: null, timesWatched: 0
        }))
    }

    /**
     * update method replaces every field a client may write
     * @param {string} id
     * @param {MovieInput} input the validated fields
     * @returns {MovieEntity}
    */
    @loggedMethod('changes one movie')
    public async update(id: string, input: MovieInput): Promise<MovieEntity> {
        return this.toView(this.existing(await this.movieRepository.updateOne({ id }, input), id))
    }

    /**
     * delete method removes a movie together with its reviews and viewings
     * @param {string} id
     * @returns {MovieEntity} the deleted movie
    */
    @loggedMethod('deletes a movie with its reviews and viewings')
    public async delete(id: string): Promise<MovieEntity> {
        const movie = this.existing(await this.movieRepository.deleteOne({ id }), id)
        await Promise.all([
            this.reviewRepository.deleteMany({ movieId: id }),
            this.viewingRepository.deleteMany({ movieId: id })
        ])
        return this.toView(movie)
    }

    /**
     * countWatched method adds one to timesWatched
     * @param {string} id
    */
    @loggedMethod('counts that a movie was watched')
    public async countWatched(id: string): Promise<void> {
        await this.movieRepository.increment({ id }, 'timesWatched')
    }

    /**
     * uploadImage method stores the given file in the DMS under the 'movie' category, then links it
     * to the movie. The token of the caller is passed on, so the DMS checks their permissions too.
     * @param {string} id
     * @param {Express.Multer.File} file
     * @param {string} uploadedBy
     * @param {string} authorizationHeader
     * @returns {MovieEntity}
    */
    @loggedMethod('stores an image and links it to the movie')
    public async uploadImage(
        id: string,
        file: Express.Multer.File,
        uploadedBy: string,
        authorizationHeader: string
    ): Promise<MovieEntity> {
        info('movie ' + id)
        this.existing(await this.movieRepository.findOne({ id }), id)
        const { id: image } = await this.fileService.uploadFile(
            file, { category: 'movie', uploadedBy }, authorizationHeader
        )
        return this.toView(this.existing(await this.movieRepository.updateOne({ id }, { image }), id))
    }

    /**
     * downloadImage method opens the image of a movie for streaming
     * @param {string} id
     * @param {'low'|'high'} quality
     * @param {string} authorizationHeader
     * @returns {DownloadTarget}
    */
    @loggedMethod('opens the image of a movie')
    public async downloadImage(
        id: string,
        quality: 'low' | 'high',
        authorizationHeader: string
    ): Promise<DownloadTarget> {
        const { image } = this.existing(await this.movieRepository.findOne({ id }), id)
        if (!image) throw new NotFoundError(`movie has no image: ${id}`, 'movie has no image')
        return await this.fileService.downloadFile(image, quality, authorizationHeader)
    }

    /** answers 404 when the repository found nothing */
    private existing(movie: MovieEntity | null, id: string): MovieEntity {
        if (!movie) throw new NotFoundError(`movie not found: ${id}`, 'movie not found')
        return movie
    }

    /**
     * toView method picks the public fields one by one - the repository hands back mongoose
     * documents, and spreading one would leak _id, __v and mongoose internals
     * @param {MovieEntity} movie
     * @returns {MovieEntity}
    */
    private toView(movie: MovieEntity): MovieEntity {
        return {
            id: movie.id,
            title: movie.title,
            description: movie.description,
            image: movie.image ?? null,
            releaseDate: movie.releaseDate,
            rating: movie.rating,
            genre: movie.genre,
            duration: movie.duration,
            director: movie.director,
            timesWatched: movie.timesWatched ?? 0
        }
    }
}
