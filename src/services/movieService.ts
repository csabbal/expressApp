import { listRequestParams, MovieEntity } from "../types/Movie"
import { component, info, loggedMethod } from '@flowstory/node'
import { movieRepository } from "../repositories"
import { FindOptions, IMovieRepository, SortOptions } from "../types/repositories"
import { BadRequestError, NotFoundError } from "../utils/error/Error"
import { v4 as uuidv4 } from "uuid"
import _ from "lodash"
import { DownloadTarget, FileService } from "./fileService"

@component({
    name: 'MovieService',
    capability: 'movies',
    description: 'Manages the movies'
})
export class MovieService {
    protected static _instance: MovieService
    constructor(protected movieRepository: IMovieRepository, protected fileService: FileService) { }

    /**
     * getInstance function provides that this class work as a singleton
     * @returns
    */
    static getInstance() {
        if (!this._instance) {
            this._instance = new MovieService(movieRepository, FileService.getInstance())
        }
        return this._instance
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
        await this.getExisting(id)
        const { id: image } = await this.fileService.uploadFile(
            file, { category: 'movie', uploadedBy }, authorizationHeader
        )
        return await this.movieRepository.updateOne({ id }, { image })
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
        const movie = await this.getExisting(id)
        if (!movie.image) throw new NotFoundError(`movie has no image: ${id}`, 'movie has no image')
        return await this.fileService.downloadFile(movie.image, quality, authorizationHeader)
    }

    private async getExisting(id: string): Promise<MovieEntity> {
        const movie = await this.movieRepository.findOne({ id })
        if (!movie) throw new NotFoundError(`movie not found: ${id}`, 'movie not found')
        return movie
    }

    /**
     * getAllMovies method take care of fetching all visible movie data from the db
     * @returns {UserEntity[]} returns with all MovieEntity via movieRepository
    */
    @loggedMethod('lists all movies')
    public async getAllMovies(): Promise<MovieEntity[]> {
        const movies = await this.movieRepository.find()
        return movies
    }

    /**
     * getMovies method take care of fetching all visible movie data from the db
     * but the return data based on the offset, limit and the sort paramaters what client define in params attribute
     * with mapRequestParamToFind method the request paramaters will be mapped to the findOptions
     * @returns {MovieEntity[]} returns with all MovieEntity based on the options via movieRepository
    */
    @loggedMethod('lists the movies matching the query')
    public async getMovies(queryParams: listRequestParams): Promise<MovieEntity[]> {
        const params = this.mapRequestParamToFind(queryParams)
        const movies = await this.movieRepository.findWithParams(params)
        return movies
    }

     /**
     * getMoviespageCount method take care of fetching all visible movie data from the db
     * but it returns only just the total numbers. it omit the offset and page params.
     * @returns {MovieEntity[]} returns with all MovieEntity based on the options via movieRepository
    */
    @loggedMethod('counts the pages of a query')
    public async getMoviesPageCount(queryParams: listRequestParams): Promise<number> {
        const { limit } = queryParams
        const movies = await this.getMovies(_.omit(queryParams, ['limit', 'offset']) as listRequestParams)
        return Math.round(movies.length / (limit ?? 1))
    }

    /**
     * getMovieById method take care of fetching one visible movie data based on the id from the db
     * @returns {MovieEntity[]} returns with all MovieEntity based on the options via movieRepository
    */
    @loggedMethod('loads one movie')
    public async getMovieById(id:string): Promise<MovieEntity|null> {
        const movies = await this.movieRepository.findOne({id})
        return movies
    }

    /**
     * updateMovie method take care of updating one visible movie data based on the id from the db
     * @returns {MovieEntity|null} returns with the updated MovieEntity via movieRepository
    */
    @loggedMethod('changes one movie')
    public async updateMovie(id: string, data: Partial<MovieEntity>): Promise<MovieEntity|null> {
        const movie = await this.movieRepository.updateOne({ id }, data)
        return movie
    }

    /**
     * createMovie method take care of creating a new movie entry in the db
     * @returns {MovieEntity} returns with the created MovieEntity via movieRepository
    */
    @loggedMethod('adds a movie')
    public async createMovie(data: Partial<MovieEntity>): Promise<MovieEntity> {
        const movie = await this.movieRepository.create({ ...data, id: uuidv4() } as MovieEntity)
        return movie
    }


    /**
     * mapRequestParamToFind method is to map the request paramaters to the findOptions
     * what is needed by the movieRepository
     * @param {listRequestParams} queryParams 
     * @returns {findOptions<IMovieRepository>} returns with the mapped findOptions
    */
    private mapRequestParamToFind(queryParams: listRequestParams): FindOptions<MovieEntity> {
        try {
            const validSortArray = (queryParams.sort ? 
                queryParams.sort.map(it => JSON.parse(it)) : []
            ) as SortOptions<MovieEntity>[]
            const params = {
                filter: queryParams.filter,
                limit: queryParams.limit,
                offset: queryParams.offset,
                sort: validSortArray
            } as any as FindOptions<MovieEntity>
            return params
        } catch (e) {
            throw new BadRequestError(e.message, 'request params are not proper')
        }
    }
}
