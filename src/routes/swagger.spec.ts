import { expect } from 'chai'
import { createSwaggerDocument } from './swagger'

describe('createSwaggerDocument', () => {
    const base = { PROTOCOL: 'https', URL: 'localhost', PORT: '8000' }
    const issuer = 'http://localhost:3200/oidc'

    it('should never contain a secret', () => {
        const env = { ...base, BUILT_IN_LOGIN: 'true', GOOGLE_CLIENT_SECRET: 'google-secret', JWT_SECRET: 'jwt-secret' }
        const text = JSON.stringify(createSwaggerDocument(env))
        expect(text).to.not.contain('google-secret')
        expect(text).to.not.contain('jwt-secret')
    })

    it('should offer the external login only when it is configured', () => {
        const on = createSwaggerDocument({ ...base, OIDC_ISSUER: issuer }) as any
        const off = createSwaggerDocument(base) as any
        expect(on.components.securitySchemes.OidcAuth.flows.authorizationCode.tokenUrl).to.equal(`${issuer}/token`)
        expect(off.components.securitySchemes).to.have.all.keys('BearerAuth')
    })

    it('should describe the endpoints of the built-in login only when it is on', () => {
        const on = createSwaggerDocument({ ...base, BUILT_IN_LOGIN: 'true' }) as any
        const off = createSwaggerDocument(base) as any
        expect(on.paths).to.include.keys('/api/auth/local', '/api/signup/local', '/api/user/all')
        expect(off.paths).to.not.have.any.keys('/api/auth/local', '/api/signup/local', '/api/user/all')
        expect(off.paths).to.include.keys('/api/movie/{id}')
    })
})
