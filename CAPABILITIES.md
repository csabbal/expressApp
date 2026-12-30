# What expressApp can do, and what is missing

`expressApp` is the base of every new REST API, so what is missing here is missing everywhere. Read this before you plan an app. Every line was
checked in the code on 2026-12-30.

The person or agent who changes the base updates this list in the same branch. Something new is finished when it has specs, is
described here and in `CLAUDE.md`, and works in a new app made with `/bootstrap-express-app`.

## 1. What it can do

**On** says how an app gets it: *always*, with a *setting* in `.env`, or *when it is created*.

| Capability | Where | On |
|---|---|---|
| **Endpoints in layers**, with an example for each of the three kinds (normal, belongs to something, process) | `Movie`, `Review`, `Viewing`; rules in `CLAUDE.md` | always; the examples are not copied into new apps |
| **External login:** accepts the tokens of the `oauth` service, permissions come from the token | `src/providers/auth/` | `OIDC_ISSUER` and `OIDC_AUDIENCE` |
| **Built-in login:** local and Google login, signup, users and permissions in an own database | `src/builtInLogin/` | created with `--login built-in` or `both`, then `BUILT_IN_LOGIN=true` and `JWT_SECRET` |
| **Permissions per endpoint**, `<component>:read` and `<component>:write` | `src/providers/auth/verifyPrivileges.ts` | always |
| **Input checks:** text, number, day, object; everything else answers 400 | `src/utils/input.ts` | always |
| **Lists** with `limit`, `offset`, `filter`, `sort` and `totalCount` | `src/utils/paging.ts`, `findWithParams` in `src/repositories/Repository.ts` | always |
| **Errors** 400, 403, 404 and 409 in one form; 401 comes from the login | `src/utils/error/Error.ts` | always |
| **Two requests at the same moment:** unique index → 409, state in the filter of the update, `increment` | `src/utils/mongoErrors.ts`, `Repository.increment`, `Review`, `Viewing` | always |
| **Several MongoDB databases**, each with its own settings | `src/providers/data/` | six `<NAME>_DB_*` settings each |
| **Files:** upload, list and download through the external DMS. Needs the external login | `src/providers/dms/`, `src/services/fileService.ts` | `DMS_API_URL` |
| **Calling another service**, with the request ID passed on; `DmsClient` is the example | `connectAxios` of `@flowstory/node` | always |
| **Logging of whole requests**, fields with passwords and tokens are masked | `@flowstory/node`, set up in `src/index.ts` | always; `FLOWSTORY_ENABLED=true` adds callers, inputs and outputs |
| **API description** (Swagger) that shows only what is switched on | `src/routes/swagger.ts` | always |
| **Specs for every layer**, without settings and without a database | `testSetup.js`, `*.spec.ts` | always |
| **Docker** for development and production, with HTTPS | `Dockerfile`, `docker-compose*.yml` | always |
| **New apps from a script**, without example content | `.claude/skills/bootstrap-express-app/` | |

**Optional parts** (`--with <name>`): none yet. They are listed in `.claude/skills/bootstrap-express-app/parts.mjs`.

## 2. What is missing

### Before an app goes to production

**Security**

- [ ] **Hide internal errors.** An unexpected error (500) sends its own message to the client, which can reveal details of the
      database. Send a general text with the `FlowStory-Request-Id`; the details belong in the log
- [ ] **Keep personal data out of the log.** Every answer of the database is logged at level `info`. Log only its size and duration,
      the content only at `debug`
- [ ] **Limit the attempts to log in and sign up.** Passwords can be guessed without any limit today
- [ ] **Limit the length of a list.** Without `limit` a list returns every record, and there is no highest value
- [ ] **Allow only known websites (CORS).** Every website may call the API now. Read the allowed addresses from a setting
- [ ] **Security headers** (`helmet`), tested together with the Swagger page
- [ ] **Check the type of uploaded files.** Only the size and the number are limited
- [ ] **Take `keys/server.key` and `keys/server.cert` out of git.** They are still tracked, although `.gitignore` names them. New apps do
      not get them

**Operation**

- [ ] **Health endpoints:** one for "the app runs", one for "the databases are connected", without a token
- [ ] **Clean shutdown:** on `SIGTERM` finish the open requests, then close the databases. An update can cut off requests now
- [ ] **Check all settings at startup** and name every missing one. Only the login does this now
- [ ] **Safer container:** do not run as `root`, leave out development packages, fix the version of MongoDB (`latest` now), add a
      health check
- [ ] **Accept every database password.** Characters such as `@` or `/` break the connection address, because they are not encoded

### So that quality stays

- [ ] **Checks on GitHub:** tests, types, lint and build for every pull request
- [ ] **Check whole new apps automatically:** the script has fast tests, but installing a new app with each login and running its checks is
      still done by hand
- [ ] **Tests with a real database** for the rules the database decides: one review per user, one open viewing, counting once
- [ ] **A lower limit for test coverage**, so that it can not get worse unnoticed
- [ ] **Move test and build tools to `devDependencies`** (`sinon`, `nodemon`, `ts-loader`, ...), and remove unused packages (`i`)
- [ ] **Automatic updates of packages.** `npm audit` reports 2 moderate problems now, `typedoc` and its `minimatch`, a development tool

### What many apps need sooner or later

- [ ] **Messages between apps** (Kafka): neither sending nor receiving
- [ ] **Changing existing data:** one way to write, run and record migrations. `blogExpressApp` has single scripts for this
- [ ] **Several changes together or none** (transactions). Deleting a movie and its reviews can stop halfway now
- [ ] **Two people edit the same thing:** today the last one wins silently. Send a version, answer 409 if it is old
- [ ] **`createdAt`, `updatedAt` and who did it** on every entity, in the base repository
- [ ] **Work in the background and on a schedule**, for example sending e-mail
- [ ] **Calling other services safely:** retry and a clear error in one place. `DmsClient` has a time limit and clear errors, but only for
      itself
- [ ] **Built-in login:** forgotten password, changing the password, ending a stolen token

### To decide

- [ ] **Version in the address** (`/api/v1`)? Helps when apps we do not control use the API; otherwise it is extra work
- [ ] **Fast search:** the filter of a list reads every record. Fine for thousands, not for millions
- [ ] **`strict` in TypeScript:** finds more mistakes, but existing code needs many small changes
