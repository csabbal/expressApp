import { expect } from 'chai'
import { listFindOptions, pageOf, parseListParams, parsePagingParams } from './paging'
import { BadRequestError } from './error/Error'

describe('paging', () => {
    describe('parsePagingParams', () => {
        it('should turn limit and offset into numbers', () => {
            expect(parsePagingParams({ limit: '20', offset: '40' })).to.deep.equal({ limit: 20, offset: 40 })
        })

        it('should accept 0', () => {
            expect(parsePagingParams({ limit: '0', offset: '0' })).to.deep.equal({ limit: 0, offset: 0 })
        })

        it('should leave missing or empty values undefined', () => {
            expect(parsePagingParams({ limit: '' })).to.deep.equal({ limit: undefined, offset: undefined })
        })

        for (const [name, value] of [
            ['limit', 'abc'], ['limit', '-1'], ['limit', '2.5'],
            ['offset', 'ten'], ['offset', '-5'], ['offset', ['1', '2']]
        ] as [string, unknown][]) {
            it(`should reject ${name}=${JSON.stringify(value)} with a BadRequestError`, () => {
                expect(() => parsePagingParams({ [name]: value })).to.throw(BadRequestError)
            })
        }
    })

    describe('parseListParams', () => {
        type Named = { id: string, name: string }
        const sortableFields: (keyof Named)[] = ['id', 'name']
        const parse = (query: Record<string, unknown>) => parseListParams<Named>(query, sortableFields)

        it('should read paging, filter and sort together', () => {
            expect(parse({ limit: '5', offset: '0', filter: 'jo', sort: '{"field":"name","direction":"desc"}' }))
                .to.deep.equal({ limit: 5, offset: 0, filter: 'jo', sort: { field: 'name', direction: 'desc' } })
        })

        it('should default the sort direction to asc', () => {
            expect(parse({ sort: '{"field":"id"}' }).sort).to.deep.equal({ field: 'id', direction: 'asc' })
        })

        it('should leave missing or empty filter and sort undefined', () => {
            expect(parse({ filter: '', sort: '' })).to.deep.equal({
                limit: undefined, offset: undefined, filter: undefined, sort: undefined
            })
        })

        for (const [description, query] of [
            ['a repeated filter', { filter: ['a', 'b'] }],
            ['a sort that is not JSON', { sort: 'name' }],
            ['a sort array', { sort: '[{"field":"name"}]' }],
            ['a repeated sort', { sort: ['{"field":"id"}', '{"field":"name"}'] }],
            ['a sort field that is not sortable', { sort: '{"field":"password"}' }],
            ['an unknown sort direction', { sort: '{"field":"name","direction":"up"}' }]
        ] as [string, Record<string, unknown>][]) {
            it(`should reject ${description} with a BadRequestError`, () => {
                expect(() => parse(query)).to.throw(BadRequestError)
            })
        }
    })

    describe('listFindOptions', () => {
        it('should page in a stable _id order', () => {
            expect(listFindOptions({ limit: 5, offset: 10 })).to.deep.equal({
                limit: 5,
                offset: 10,
                filter: undefined,
                sort: [{ field: '_id', direction: 'asc' }]
            })
        })

        it('should sort by the requested field first and keep _id as the tie breaker', () => {
            expect(listFindOptions({ filter: 'jo', sort: { field: 'id', direction: 'desc' } })).to.deep.equal({
                limit: undefined,
                offset: undefined,
                filter: 'jo',
                sort: [{ field: 'id', direction: 'desc' }, { field: '_id', direction: 'asc' }]
            })
        })
    })

    describe('pageOf', () => {
        const items = ['a', 'b', 'c', 'd']

        it('should cut out the page', () => {
            expect(pageOf(items, { limit: 2, offset: 1 })).to.deep.equal(['b', 'c'])
        })

        it('should return everything from the offset on without a limit', () => {
            expect(pageOf(items, { offset: 3 })).to.deep.equal(['d'])
            expect(pageOf(items, {})).to.deep.equal(items)
        })
    })
})
