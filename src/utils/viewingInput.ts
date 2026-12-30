import { parseBody, parseText } from './input'

/** Longer than any id we create */
const MAX_ID_LENGTH = 100

/**
 * parseViewingStart validates the body that starts a viewing. The user comes from the token.
 * @param {unknown} body
 * @returns {string} the id of the movie
 */
export function parseViewingStart(body: unknown): string {
    return parseText(parseBody(body).movieId, 'movieId', MAX_ID_LENGTH)
}
