import { expect } from 'chai'
import { BadRequestError } from './error/Error'
import { parseBody, parseDate, parseNumber, parseText } from './input'

describe('input', () => {
    const rejects = (parse: () => unknown) => expect(parse).to.throw(BadRequestError)

    describe('parseBody', () => {
        for (const body of [undefined, null, 'text', [{}]]) {
            it(`should reject ${JSON.stringify(body)}`, () => rejects(() => parseBody(body)))
        }
    })

    describe('parseText', () => {
        it('should trim the text and accept the longest one', () => {
            expect(parseText('  abc ', 'title', 3)).to.equal('abc')
        })

        for (const value of [undefined, null, 1, { $ne: null }, '   ', 'abcd']) {
            it(`should reject ${JSON.stringify(value)}`, () => rejects(() => parseText(value, 'title', 3)))
        }
    })

    describe('parseNumber', () => {
        it('should accept both ends of the range', () => {
            expect(parseNumber(0, 'rating', { min: 0, max: 10 })).to.equal(0)
            expect(parseNumber(10, 'rating', { min: 0, max: 10 })).to.equal(10)
        })

        for (const value of [undefined, '5', NaN, -0.1, 10.1]) {
            it(`should reject ${value} (${typeof value})`, () =>
                rejects(() => parseNumber(value, 'rating', { min: 0, max: 10 })))
        }
    })

    describe('parseDate', () => {
        it('should accept a day of the calendar', () => {
            expect(parseDate('2024-02-29', 'releaseDate')).to.equal('2024-02-29')
        })

        for (const value of [undefined, 20240229, '2023-02-29', '2024-13-01', '2024-2-9', '2024-02-29T10:00:00Z']) {
            it(`should reject ${value}`, () => rejects(() => parseDate(value, 'releaseDate')))
        }
    })
})
