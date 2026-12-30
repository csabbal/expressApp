import { expect } from 'chai'
import sinon, { SinonSandbox } from 'sinon'
import { RepositoryFactory } from './index'
import { MovieRepository } from './Movie.repository'

describe('RepositoryFactory', () => {
    let sandbox: SinonSandbox
    let factory: RepositoryFactory

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        factory = new RepositoryFactory()
    })
    afterEach(() => {
        sandbox.restore()
    })

    describe('create', () => {
        it('should instantiate the Repositories', () => {
            factory.create()
            expect(factory.repositories.Movie).to.be.instanceOf(MovieRepository)
        })

        it('should throw if MOVIE_DB_TYPE is not mongo', () => {
            const original = process.env.MOVIE_DB_TYPE
            process.env.MOVIE_DB_TYPE = 'other'
            try {
                expect(() => factory.create()).to.throw('movie database type is unknown')
                expect(factory.repositories.Movie).to.be.undefined
            } finally {
                process.env.MOVIE_DB_TYPE = original
            }
        })
    })

})
