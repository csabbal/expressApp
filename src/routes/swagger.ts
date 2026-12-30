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
 * Builds the API description. It contains only what is switched on, and it is public: never put a
 * secret in here.
 * @param {NodeJS.ProcessEnv} env
 */
export function createSwaggerDocument(env: NodeJS.ProcessEnv = process.env) {
    const {
        PROTOCOL: protocol, URL: url, PORT: port,
        OIDC_ISSUER: issuer, DMS_API_URL: dmsUrl
    } = env
    const { name, version, description } = packageJson
    const isBuiltInLoginOn = env.BUILT_IN_LOGIN === 'true' // [BUILT-IN LOGIN]

    return swaggerJsDoc({
        definition: {
            openapi: '3.0.0',
            info: { title: name, version, description },
            servers: [{ url: `${protocol}://${url}:${port}` }],
            // One tag per resource, ordered as the routes are mounted
            tags: [
                ...(isBuiltInLoginOn ? [{ name: 'Auth', description: 'Built-in login' }] : []), // [BUILT-IN LOGIN]
                { name: 'Movie', description: 'The movie catalog' }, // [EXAMPLE]
                { name: 'Review', description: 'The reviews of a movie' }, // [EXAMPLE]
                { name: 'Viewing', description: 'What the caller watches' }, // [EXAMPLE]
                ...(dmsUrl ? [{ name: 'File', description: 'File upload and download - stored in the DMS' }] : [])
            ],
            // every endpoint takes a token of any configured login, unless it says `security: []`
            security: [...(issuer ? [{ OidcAuth: [] }] : []), { BearerAuth: [] }],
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
        // the routes that need the DMS are not mounted without it
        apis: [
            ...(isBuiltInLoginOn ? ['./src/builtInLogin/routes/*.ts'] : []), // [BUILT-IN LOGIN]
            dmsUrl ? './src/routes/*.ts' : './src/routes/!(file|*Image).ts'
        ]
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
