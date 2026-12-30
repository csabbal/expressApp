import { BadRequestError } from './error/Error'
import { FindOptions, IEntity, SortOptions } from '../types/repositories'

export interface PagingParams {
    limit?: number
    offset?: number
}

export interface ListParams<T extends IEntity = IEntity> extends PagingParams {
    filter?: string
    sort?: SortOptions<T>
}

/**
 * parsePagingParam turns a limit or offset querystring value into a number. A missing value
 * stays undefined, anything that is not a non-negative integer is rejected with a BadRequestError
 * @param {unknown} value the raw querystring value
 * @param {string} name the paramater's name for the error message
 * @returns {number | undefined}
 */
function parsePagingParam(value: unknown, name: string): number | undefined {
    if (value === undefined || value === '') return undefined
    const parsed = Number(value)
    if (typeof value !== 'string' || !Number.isInteger(parsed) || parsed < 0) {
        throw new BadRequestError(`${name} must be a non-negative integer`)
    }
    return parsed
}

/**
 * parsePagingParams reads the optional limit and offset paramaters of an /all endpoint
 * from the querystring
 * @param {Record<string, unknown>} query the request's querystring
 * @returns {PagingParams}
 */
export function parsePagingParams(query: Record<string, unknown>): PagingParams {
    return {
        limit: parsePagingParam(query.limit, 'limit'),
        offset: parsePagingParam(query.offset, 'offset')
    }
}

/**
 * parseFilter reads the optional filter querystring value, the text every String and Number
 * field of an item is searched for (case insensitive)
 * @param {unknown} value the raw querystring value
 * @returns {string | undefined}
 */
function parseFilter(value: unknown): string | undefined {
    if (value === undefined || value === '') return undefined
    if (typeof value !== 'string') throw new BadRequestError('filter must be a string')
    return value
}

/**
 * parseSort reads the optional sort querystring value: one JSON encoded {field, direction}
 * object, e.g. {"field":"name","direction":"desc"}. The direction defaults to asc and the
 * field has to be one of the sortableFields
 * @param {unknown} value the raw querystring value
 * @param {(keyof T)[]} sortableFields the fields the items may be sorted by
 * @returns {SortOptions<T> | undefined}
 */
function parseSort<T extends IEntity>(
    value: unknown,
    sortableFields: readonly (keyof T)[]
): SortOptions<T> | undefined {
    if (value === undefined || value === '') return undefined
    const invalidSort = new BadRequestError('sort must be a JSON object like {"field":"name","direction":"asc"}')
    if (typeof value !== 'string') throw invalidSort
    let parsed: unknown
    try {
        parsed = JSON.parse(value)
    } catch {
        throw invalidSort
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw invalidSort
    const { field, direction = 'asc' } = parsed as Record<string, unknown>
    if (!sortableFields.includes(field as keyof T)) {
        throw new BadRequestError(`sort field must be one of: ${sortableFields.join(', ')}`)
    }
    if (direction !== 'asc' && direction !== 'desc') throw new BadRequestError('sort direction must be asc or desc')
    return { field: field as keyof T, direction }
}

/**
 * parseListParams reads the optional limit, offset, filter and sort paramaters of an /all
 * endpoint from the querystring
 * @param {Record<string, unknown>} query the request's querystring
 * @param {(keyof T)[]} sortableFields the fields the items may be sorted by
 * @returns {ListParams<T>}
 */
export function parseListParams<T extends IEntity>(
    query: Record<string, unknown>,
    sortableFields: readonly (keyof T)[]
): ListParams<T> {
    return {
        ...parsePagingParams(query),
        filter: parseFilter(query.filter),
        sort: parseSort<T>(query.sort, sortableFields)
    }
}

/**
 * listFindOptions builds the findWithParams options for one page of the filtered items. The
 * items are ordered by the requested sort first, then by insertion (_id), so consecutive
 * pages neither overlap nor skip items even when the sort field has equal values.
 * @param {ListParams<T>} params
 * @returns {FindOptions<T>}
 */
export function listFindOptions<T extends IEntity>({ limit, offset, filter, sort }: ListParams<T>): FindOptions<T> {
    return {
        limit,
        offset,
        filter,
        sort: [...(sort ? [sort] : []), { field: '_id', direction: 'asc' }]
    } as any as FindOptions<T>
}

/**
 * pageOf cuts one page out of a list that was fetched as a whole, for sources that can not
 * page on their own side
 * @param {T[]} items every item
 * @param {PagingParams} paging
 * @returns {T[]} the items between offset and offset + limit, all of them from offset on without limit
 */
export function pageOf<T>(items: T[], { limit, offset }: PagingParams): T[] {
    const start = offset ?? 0
    return items.slice(start, limit ? start + limit : undefined)
}
