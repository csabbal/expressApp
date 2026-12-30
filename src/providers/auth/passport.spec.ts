import { expect } from 'chai'
import sinon, { SinonStub } from 'sinon'
import { addExternalLogin } from './externalLogin'
import { addPassportToApp, TokenLogins } from './passport'

describe('logins', () => {
    let passport: { use: SinonStub, authenticate: SinonStub }
    let handler: SinonStub
    let logins: TokenLogins
    const { OIDC_ISSUER, OIDC_AUDIENCE } = process.env

    beforeEach(() => {
        handler = sinon.stub()
        passport = { use: sinon.stub(), authenticate: sinon.stub().returns(handler) }
        logins = new TokenLogins(passport as any)
        delete process.env.OIDC_ISSUER
        delete process.env.OIDC_AUDIENCE
    })
    after(() => {
        if (OIDC_ISSUER) process.env.OIDC_ISSUER = OIDC_ISSUER
        else delete process.env.OIDC_ISSUER
        if (OIDC_AUDIENCE) process.env.OIDC_AUDIENCE = OIDC_AUDIENCE
        else delete process.env.OIDC_AUDIENCE
    })

    describe('TokenLogins', () => {
        it('should stop the start when no login was added', () => {
            expect(() => logins.assertAny()).to.throw('no login is configured')
        })

        it('should accept every added login, also one added after requireJwt was handed to a route', () => {
            const { requireJwt } = logins
            logins.add('jwt-oidc', {} as any)
            logins.add('jwt', {} as any)
            const [req, res, next] = [{}, {}, sinon.stub()] as any[]
            requireJwt(req, res, next)
            expect(passport.authenticate.calledOnceWith(['jwt-oidc', 'jwt'], { session: false })).to.be.true
            expect(handler.calledOnceWith(req, res, next)).to.be.true
            expect(() => logins.assertAny()).to.not.throw()
        })
    })

    describe('addExternalLogin', () => {
        it('should add nothing when it is not configured', () => {
            addExternalLogin(logins)
            expect(passport.use.called).to.be.false
        })

        it('should add the strategy when issuer and audience are set', () => {
            process.env.OIDC_ISSUER = 'http://localhost:3200/oidc'
            process.env.OIDC_AUDIENCE = 'urn:oauth-provider:services'
            addExternalLogin(logins)
            expect(passport.use.calledOnceWith('jwt-oidc')).to.be.true
        })

        for (const name of ['OIDC_ISSUER', 'OIDC_AUDIENCE']) {
            it(`should throw when only ${name} is set`, () => {
                process.env[name] = 'value'
                expect(() => addExternalLogin(logins)).to.throw('must be set together')
            })
        }
    })

    it('addPassportToApp should add one middleware', () => {
        const app = { use: sinon.stub() }
        addPassportToApp(app as any)
        expect(app.use.calledOnce).to.be.true
    })
})
