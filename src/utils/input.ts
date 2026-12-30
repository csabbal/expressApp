import _ from 'lodash'
import { BadRequestError } from './error/Error'

/**
 * The checks every ...Input.ts file is built from. They answer 400 with the name of the wrong field.
 */

/**
 * parseBody makes sure that a request body is an object, so its fields can be read
 * @param {unknown} body
 */
export function parseBody(body: unknown): Record<string, unknown> {
    if (!_.isPlainObject(body)) throw new BadRequestError('the request body must be an object')
    return body as Record<string, unknown>
}

/**
 * parseText reads a required text and trims it. It accepts nothing but a string, so a query object
 * such as { "$ne": null } can not reach the database.
 * @param {unknown} value
 * @param {string} name the name of the field for the error message
 * @param {number} maxLength
 */
export function parseText(value: unknown, name: string, maxLength: number): string {
    if (typeof value !== 'string') throw new BadRequestError(`${name} must be a string`)
    const text = value.trim()
    if (!text) throw new BadRequestError(`${name} must not be empty`)
    if (text.length > maxLength) throw new BadRequestError(`${name} must be at most ${maxLength} characters`)
    return text
}

/**
 * parseNumber reads a required number between min and max
 * @param {unknown} value
 * @param {string} name the name of the field for the error message
 * @param {{min: number, max: number}} range
 */
export function parseNumber(value: unknown, name: string, { min, max }: { min: number, max: number }): number {
    if (typeof value !== 'number' || !(value >= min && value <= max)) {
        throw new BadRequestError(`${name} must be a number from ${min} to ${max}`)
    }
    return value
}

/**
 * parseDate reads a required day in the form YYYY-MM-DD that exists in the calendar
 * @param {unknown} value
 * @param {string} name the name of the field for the error message
 */
export function parseDate(value: unknown, name: string): string {
    const isDay = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    const time = isDay ? new Date(`${value}T00:00:00Z`) : null
    if (!time || isNaN(time.getTime()) || time.toISOString().slice(0, 10) !== value) {
        throw new BadRequestError(`${name} must be a date like 2010-07-16`)
    }
    return value as string
}
