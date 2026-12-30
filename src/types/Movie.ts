import { IEntity } from './repositories'

export interface MovieEntity extends IEntity {
    title: string
    description: string
    /** the id of the file in the DMS, null without an image */
    image: string | null
    /** YYYY-MM-DD */
    releaseDate: string
    rating: number
    genre: string
    duration: string
    director: string
    /** how many viewings were ended; only the server changes it */
    timesWatched: number
}

/** What a client may write. The other fields belong to the server. */
export type MovieInput = Omit<MovieEntity, 'id' | 'image' | 'timesWatched'>

export const MOVIE_LIMITS = { text: 200, description: 2000, rating: { min: 0, max: 10 } }

/** The fields the list may be sorted by */
export const MOVIE_SORT_FIELDS: readonly (keyof MovieEntity)[] =
    ['title', 'releaseDate', 'rating', 'genre', 'director', 'timesWatched']
