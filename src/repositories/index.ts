import dotenv from 'dotenv'
import { MovieModel } from "../entities/Movie.schema" // [EXAMPLE]
import { ReviewModel } from "../entities/Review.schema" // [EXAMPLE]
import { ViewingModel } from "../entities/Viewing.schema" // [EXAMPLE]
import { MovieRepository } from "./Movie.repository" // [EXAMPLE]
import { ReviewRepository } from "./Review.repository" // [EXAMPLE]
import { ViewingRepository } from "./Viewing.repository" // [EXAMPLE]
import { IRepositories } from "../types/repositories"
dotenv.config()

/**
 * Builds every repository. Every repository implementation here is mongo-only
 * (it wraps a Mongoose Model), so before constructing the repositories backed
 * by a given DataSource, check that DataSource's own <PREFIX>_DB_TYPE - the
 * same way DataSourceFactory.create() (providers/data/index.ts) checks it
 * before building the DataSource itself. Different DataSources can be
 * different types, so there is no single app-wide check to do this with.
 */
export class RepositoryFactory {
    repositories: IRepositories = {} as any

    create() {
        // ================================================================
        // [BUSINESS] Register your domain repositories here.
        // When bootstrapping a new app: remove the movie case below and add your own.
        // ================================================================
        switch (process.env.MOVIE_DB_TYPE) { // [EXAMPLE]
            case 'mongo':
                this.repositories.Movie = new MovieRepository(MovieModel)
                this.repositories.Review = new ReviewRepository(ReviewModel)
                this.repositories.Viewing = new ViewingRepository(ViewingModel)
                break
            default:
                throw new Error('movie database type is unknown')
        }
    }

}
function initRepositories() {
    const factory = new RepositoryFactory()
    factory.create()
    return factory.repositories
}
const repositories = initRepositories()

// [EXAMPLE] Remove and add your own domain repository exports
export const movieRepository = repositories.Movie
export const reviewRepository = repositories.Review
export const viewingRepository = repositories.Viewing
