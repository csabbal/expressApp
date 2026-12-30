import { SwaggerUiOptions } from 'swagger-ui-express'
import swaggerJsDoc from 'swagger-jsdoc'
import * as packageJson from '../../package.json'

// Scopes the ../oauth service grants; the token's claims are what this app authorizes against.
const oidcScopes = {
    openid: 'Identify the signed in user',
    profile: 'Read the name and email claims',
    permissions: 'Read the permission claims this app authorizes against'
}

/**
 * Builds the API description. It offers only the logins that are switched on, and it is public:
 * never put a secret in here.
 * @param {NodeJS.ProcessEnv} env
 */
export function createSwaggerDocument(env: NodeJS.ProcessEnv = process.env) {
    const { PROTOCOL: protocol, URL: url, PORT: port, OIDC_ISSUER: issuer, BUILT_IN_LOGIN: builtInLogin } = env
    const { name, version, description } = packageJson
    const isBuiltInLoginOn = builtInLogin === 'true'

    return swaggerJsDoc({
        definition: {
            openapi: '3.0.0',
            info: { title: name, version, description },
            servers: [{ url: `${protocol}://${url}:${port}` }],
            // One tag per resource, ordered as the routes are mounted
            tags: [
                ...(isBuiltInLoginOn ? [{ name: 'Auth', description: 'Built-in login, signup and users' }] : []),
                { name: 'Movie', description: 'Movie (example)' },
                { name: 'General', description: 'File upload and download' }
            ],
            components: {
                securitySchemes: {
                    BearerAuth: {
                        type: 'http',
                        scheme: 'bearer',
                        bearerFormat: 'JWT',
                        description: 'Paste an access token'
                    },
                    ...(issuer && {
                        OidcAuth: {
                            type: 'oauth2',
                            description: 'Log in through the external OAuth/IAM service (authorization code + PKCE)',
                            flows: {
                                authorizationCode: {
                                    authorizationUrl: `${issuer}/auth`,
                                    tokenUrl: `${issuer}/token`,
                                    scopes: oidcScopes
                                }
                            }
                        }
                    })
                }
            }
        },
        apis: ['./src/routes/*', ...(isBuiltInLoginOn ? ['./src/builtInLogin/routes/*'] : [])]
    })
}

/**
 * Settings of the page. It runs in the browser, so it logs in as a public client: PKCE protects the
 * login instead of a client secret.
 * @param {NodeJS.ProcessEnv} env
 */
export function createSwaggerUiOptions(env: NodeJS.ProcessEnv = process.env): SwaggerUiOptions {
    const { PROTOCOL: protocol, URL: url, PORT: port, OIDC_SWAGGER_CLIENT_ID: clientId = 'swagger-ui' } = env
    return {
        swaggerOptions: {
            oauth2RedirectUrl: `${protocol}://${url}:${port}/api/docs/oauth2-redirect.html`,
            persistAuthorization: true,
            oauth: {
                clientId,
                scopes: Object.keys(oidcScopes).join(' '),
                usePkceWithAuthorizationCodeGrant: true
            }
        }
    }
}
