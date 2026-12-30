import { MOVIE_LIMITS, MOVIE_SORT_FIELDS, MovieEntity, MovieInput } from '../types/Movie'
import { parseBody, parseDate, parseNumber, parseText } from './input'
import { ListParams, parseListParams } from './paging'

/**
 * parseMovieInput validates the body of a create or an update. Only the fields listed here are read:
 * id, image, timesWatched and unknown fields are ignored.
 * @param {unknown} body
 * @returns {MovieInput}
 */
export function parseMovieInput(body: unknown): MovieInput {
    const raw = parseBody(body)
    return {
        title: parseText(raw.title, 'title', MOVIE_LIMITS.text),
        description: parseText(raw.description, 'description', MOVIE_LIMITS.description),
        releaseDate: parseDate(raw.releaseDate, 'releaseDate'),
        rating: parseNumber(raw.rating, 'rating', MOVIE_LIMITS.rating),
        genre: parseText(raw.genre, 'genre', MOVIE_LIMITS.text),
        duration: parseText(raw.duration, 'duration', MOVIE_LIMITS.text),
        director: parseText(raw.director, 'director', MOVIE_LIMITS.text)
    }
}

/**
 * parseMovieListParams reads limit, offset, filter and sort of the list
 * @param {Record<string, unknown>} query
 * @returns {ListParams<MovieEntity>}
 */
export function parseMovieListParams(query: Record<string, unknown>): ListParams<MovieEntity> {
    return parseListParams<MovieEntity>(query, MOVIE_SORT_FIELDS)
}
