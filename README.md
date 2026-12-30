# Express App

A REST API in TypeScript: Express, MongoDB, Webpack.

<!-- [TEMPLATE] start -->
It is the template of our Node.js REST APIs. A new app takes over its structure, login, logging, error handling and test style,
but none of its example content.

**Creating a new app:** ask Claude Code for `/bootstrap-express-app` in this folder, or run the script yourself:

```bash
node .claude/skills/bootstrap-express-app/bootstrap.mjs \
  --dir ../shop-api --name shop-api --description "Products and orders" --login external
```

`--login` is `external` (tokens of the `oauth` service), `built-in` (own users) or `both`. `--with <name>` adds optional parts. The folder
must be empty, or hold only `PRD/` and its git repository. `/add-resource` then adds the resources.

What the template can do and what is missing: [CAPABILITIES.md](CAPABILITIES.md).

**The examples** show three ways of building an endpoint: `Movie` (the normal case), `Review` (belongs to a movie and an author) and
`Viewing` (something that starts and ends).
<!-- [TEMPLATE] end -->

The rules for the code are in [CLAUDE.md](CLAUDE.md).

## Running it

You need Docker, or Node.js 22 and a MongoDB.

1. **Settings.** `.env.sample` explains every setting:

   ```bash
   cp .env.sample .env
   ```

2. **Certificate.** The app serves HTTPS with a key that is not in git. Create your own:

   ```bash
   openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
     -keyout keys/server.key -out keys/server.cert -subj "/CN=localhost"
   ```

3. **Start:**

   ```bash
   docker compose up                                        # as in production
   docker compose -f docker-compose-development.yml up      # rebuilds after every change
   ```

- App: `https://localhost:8000`. The browser warns about the certificate, because you signed it yourself.
- API description: `https://localhost:8000/api/docs`

The database container loads the data in `data/dump` when it starts for the first time.

### Docker Swarm

```bash
docker swarm init                                          # only once
docker compose build
docker stack deploy -c docker-compose.yml express-app      # docker stack rm express-app removes it
```

Swarm needs the network driver `overlay` in `docker-compose.yml`; `docker compose up` needs `bridge`.

## Logging in

Every endpoint needs an access token. In Swagger, click **Authorize**.

**External login (`OidcAuth`).** Set `OIDC_ISSUER` and `OIDC_AUDIENCE`. The token contains the permissions, for example `file:read`.
Swagger logs in as a public client with PKCE. Two things have to be set up once in the OAuth service:

1. A public client (`token_endpoint_auth_method: 'none'`) with the ID in `OIDC_SWAGGER_CLIENT_ID` (default `swagger-ui`) and the
   redirect address `https://localhost:8000/api/docs/oauth2-redirect.html`.
2. The address of this app has to be allowed by its CORS settings.

<!-- [BUILT-IN LOGIN] start -->
**Built-in login (`BearerAuth`).** Set `BUILT_IN_LOGIN=true` and `JWT_SECRET`. `POST /api/auth/local` gives a token that is valid for 12
hours; paste it into **Authorize**. The database starts with two invented users, for development only:

| User | Password | May |
|---|---|---|
| `admin` | `admin-password` | everything |
| `user` | `user-password` | read, and write their own things |

Google login is added by `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, from the
[Google Cloud Console](https://console.cloud.google.com) under **APIs & Services → Credentials**.
<!-- [BUILT-IN LOGIN] end -->

## Files

Files are stored in the external DMS. Set `DMS_API_URL` to switch on `/api/file`. The DMS accepts only tokens of the external login.

## Checks

```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

They need no `.env` and no database.

## Not included

Think about these before an app goes to production: security headers (`helmet`), a limit on the number of requests, a health
endpoint, closing the database connections on shutdown, compression, and a CI pipeline.
