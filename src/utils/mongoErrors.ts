/** MongoDB's code for an insert that a unique index refused */
const DUPLICATE_KEY = 11000

/**
 * isDuplicateKeyError tells whether a unique index refused the document. Two requests at the same
 * moment both pass an earlier check, so only the index can decide which one came first.
 * @param {unknown} error
 */
export function isDuplicateKeyError(error: unknown): boolean {
    return (error as { code?: unknown })?.code === DUPLICATE_KEY
}
