# Express App

TypeScript/Express REST API with MongoDB, Webpack build, Passport auth, FlowStory logging, Swagger docs.

<!-- [TEMPLATE] start -->
## Purpose

This is the **template of all our Node.js REST APIs**, not a finished app. A new app takes over the way of building: folders,
layers, file names, login, logging, error handling and test style. It never takes over the content.

- `/bootstrap-express-app` creates a new app from this template, without the examples and their database.
- `/add-resource` adds a resource to an app, following one of the three examples.
- `CAPABILITIES.md` lists what the template can do, how it is switched on, and what is missing. Update it with every change.
- `docs/solutions/` explains every later change of the template: why, how it works, what was tested.

Markers say what the bootstrap removes. They stand at the end of a line, or around a block with `start` and `end`:

| Marker | Meaning |
|---|---|
| `[EXAMPLE]` | belongs to `Movie`, `Review` or `Viewing`; removed from every new app |
| `[TEMPLATE]` | is only about this template; removed from every new app |
| `[BUILT-IN LOGIN]` | removed when the new app uses only the external login |
| the marker of an optional part | removed unless the part is chosen with `--with`; see `parts.mjs` next to the script |
| `[BUSINESS]` | the place for an app's own code; stays |
| `[INFRASTRUCTURE]` | needed by every app; stays |

Mark new code of an example in the same way. A new example file must match a pattern in
`.claude/skills/bootstrap-express-app/bootstrap.mjs`. After a change of the markers or the script, run
`node --test .claude/skills/bootstrap-express-app/`, create an app with the script and run its checks.
<!-- [TEMPLATE] end -->

## How we work

This is the normal way of every development, unless the user asks for something else:

1. **Plan first.** Bigger work starts with a short PRD in `PRD/`: why, what changes, what does not, and the order of the steps.
   Start when the user has approved it. Mark your own assumptions, so that they can be corrected.
2. **One step at a time.** A step is finished when tests, types, lint and build pass, and the changed endpoints were called in
   the running app. Only then start the next one.
3. **Commit every finished step** on a feature branch, in the style below. Stage the files you changed by name, not with
   `git add -A`.
4. **Never push, merge or open a pull request** unless the user asks for it.
5. **Report every finished step**: which one of how many, what works now, what was found on the way. Say it when a check failed or
   was skipped. Go on without waiting for an answer, unless a decision is needed.
6. **Say clearly when everything is ready**, with what is left for the user to do.

If reality differs from the plan, update the PRD in the same commit and mention it in the report.

## Stack

- **Runtime**: Node.js, Express, TypeScript compiled via Webpack
- **DB**: MongoDB via Mongoose
- **Auth**: Passport, see [Login](#login)
- **Files**: stored in the external DMS (`DMS_API_URL`)
- **Tests**: Mocha + Sinon + Chai, Supertest for whole requests
- **Process manager**: PM2 (production)

## Project structure

Layered architecture: routes → controllers → services → repositories. Follow SOLID principles.

| Folder | Holds |
|---|---|
| `src/routes/` | paths, `requireJwt`, `verifyPrivileges`, and the Swagger description of every endpoint |
| `src/controllers/` | read the request, call one service method, answer; `try/catch` with `next(e)` |
| `src/services/` | the rules; choose the public fields of an answer (`toView`) |
| `src/repositories/` | the queries; everything common is in `Repository.ts` |
| `src/entities/` | Mongoose schemas with their indexes |
| `src/types/` | the entity, its input type and its limits |
| `src/utils/<name>Input.ts` | the input checks of one resource, built from `src/utils/input.ts` |
| `src/providers/` | login, databases, DMS |

- Controllers, services and repositories are singletons with `getInstance()`; what they need comes in through the constructor.
- New resources are registered in `src/routes/index.ts`, `src/routes/swagger.ts` (tag), `src/repositories/index.ts`,
  `src/types/repositories.ts` and `src/index.ts` (capability); a new database in `src/providers/data/index.ts`.
- Each spec is next to its file (`productService.spec.ts`). Every layer has one, covering success, empty and error cases. The
  settings of the specs come from `testSetup.js`, never from `.env`.

### Rules of an endpoint

- **Input is checked before the service is called.** The `...Input.ts` file reads only the allowed fields; wrong values answer 400.
  A query value never goes to the database unchecked.
- **The user comes from the token** (`req.user.id`), never from the body or the path.
- **Answers contain chosen fields.** Never send a Mongoose document: it holds `_id` and `__v`.
- **A list** takes `limit`, `offset` and where useful `filter` and `sort` (`parseListParams`), and answers `{ items, totalCount }`.
- **Errors** are `BadRequestError` 400, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409. The first text is for the
  log, the second for the client.
- **The database decides what two requests at the same moment could break**: a unique index (then `isDuplicateKeyError` → 409),
  the state as a part of the update's filter, `increment` instead of reading and writing.
- Permissions are `<component>:read` and `<component>:write`.

### Three ways of building

| Kind | Example | Use it when |
|---|---|---|
| Normal | `Movie`: `/all`, `/:id`, `POST`, `PUT`, `DELETE` | things that everybody with the permission manages |
| Belongs to something | `Review`: `/movie/:movieId/review` | it can not exist without its parent, and has an author. The parent must exist (404); others may read it but not change it (403); deleting the parent deletes it |
| Process | `Viewing`: `POST /start`, `PUT /:id/end` | something starts, has a state and ends. A wrong state answers 409; records of others answer 404, as if they did not exist |

The code of the examples and the skill `add-resource` are in the template, `expressApp`, normally next to this folder
(`../expressApp`).

A service uses the service of another resource, not its repository. The only exception avoids a circle: the parent deletes its
children through their repositories, because their services already use the parent's.

### Same behavior on several resources

When two or more resources get the same feature, build it this way without asking first:

- **Shared code goes in one abstract ancestor class**, and each resource gets its own small descendant holding only what
  differs: its service, which path ids it reads. One class must not serve several resources by checking which one it got
  (`if (commentId) ... else ...`, a `type` switch).
- **The route decides.** Each resource's path is mounted with that resource's own controller instance. Identical routes
  come from one router function that takes the controller, so endpoints and permissions can't drift apart.
- **The ancestor depends on an interface**, not on the concrete services. A new resource is then a new descendant plus a
  mount line, with no change to the shared code.
- The same holds for the other layers: a shared base repository, or a shared service the resource services delegate to.
- With only one resource, write a plain class. Extract the ancestor when the second one arrives.

`ReactionController` in `blogExpressApp` is an example.

## Login

Routes import `requireJwt` and `verifyPrivileges` from `src/providers/auth` and never know how the user logged in.

- **External login** (the default): accepts the tokens of the `oauth` service. The permissions come from the token, so no user
  database is needed. On when `OIDC_ISSUER` and `OIDC_AUDIENCE` are set.
<!-- [BUILT-IN LOGIN] start -->
- **Built-in login**: local login, Google login, signup, users and permissions, in the `auth` database. On with
  `BUILT_IN_LOGIN=true`; needs `JWT_SECRET`. Everything is in `src/builtInLogin/`, and nothing else imports from there except
  the lines marked `[BUILT-IN LOGIN]`. Its tokens end after 12 hours, and permissions are read at every request.
- Both can be on together.
<!-- [BUILT-IN LOGIN] end -->
- Without any login the app stops at startup.

The DMS accepts only tokens of the external login, so uploading files needs it.

## Logging

All logging goes through `@flowstory/node`, set up once in `src/index.ts`. There is no logger of our own.

- **Every controller, service and repository class** gets `@component({ name, capability, description })`; `name` is needed
  because the build shortens class names. `capability` must be one of the list in `src/index.ts`; a new one is added there with
  a short explanation. An abstract ancestor without `@component` logs under the name of its descendant.
- **Every public async method** gets `@loggedMethod('<sentence>')`: what it does, a verb in lower case, at most about 10 words.
- `info('...')` adds a note to the current call; `logger` is for lines that belong to no method. `describe(x)` turns an object
  into masked, shortened text. Never put an object into a log with `JSON.stringify`.
- **Passwords, tokens and secrets never reach the log.** Fields that hold one are masked by name; add new names to `maskKeys`.
- The repositories get their database and table from the `resource` of the base class `Repository`.
- Middleware that loses the request context (multer) is wrapped in `keepContext`; axios clients of our own apps go through
  `connectAxios`.
- `FLOWSTORY_ENABLED=true` adds callers, inputs, outputs and durations to the log (development only). `LOG_LEVEL` is the level.
- Every answer has the header `FlowStory-Request-Id`; the lines of that request in `logs/` carry the same ID.
- **Updating the package:** it is not on npm; `package.json` has the address of a release of `github.com/csabbal/flowstory-node`.
  Make a new release there (see its README), then `npm install <address of its .tgz>`.

## Commands

```bash
npm test               # all specs, needs no .env and no database
npx tsc --noEmit       # types
npm run lint           # ESLint
npm run build          # Webpack production build → build/index.js
npm run start:dev      # build and watch; run:dev starts the result
npm run test:coverage
npm run typedoc        # writes the API of the code to docs/
npm run seed:movies -- --yes   # replaces the example movies <!-- [EXAMPLE] -->
npm run seed:auth -- --yes     # replaces the users with two invented ones <!-- [BUILT-IN LOGIN] -->
```

## Commit messages

```
[scope] lowercase past-tense summary of what changed

Optional body: why the change was made and anything non-obvious about it,
wrapped at 72 columns. Leave it out when the subject says it all.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
```

- **Scope** in square brackets: the resource or area touched, in camelCase as it appears in the code (`[paging]`, `[auth]`, `[docs]`)
- **Subject** starts lowercase, uses past tense (`added`, `fixed`, `removed`), no trailing period, ≤ 72 chars
- **One logical change per commit**: split the groundwork from the feature that uses it
- **Trailer** `Co-Authored-By`, with the current model, only when Claude wrote or co-wrote the change

## Settings

`.env.sample` lists and explains every setting. Running the app: see `README.md`.

## Endpoints

- App: `https://localhost:8000` (self-signed cert, accept the browser warning)
- Swagger: `https://localhost:8000/api/docs`. It shows only what is switched on
- Resources: `GET /api/flowstory/resources` (any valid token): the databases the app opened, with their status
- File: `/api/file`, only with `DMS_API_URL`. Needs `file:read` / `file:write`
<!-- [BUILT-IN LOGIN] start -->
- Built-in login: `POST /api/auth/local`, `POST /api/auth/logout`, `GET /api/auth/google` (with a Google client),
  `POST /api/signup/local`, `GET /api/user/all`
<!-- [BUILT-IN LOGIN] end -->
<!-- [EXAMPLE] start -->
- Movie: `GET /api/movie/all`, `GET|PUT|DELETE /api/movie/:id`, `POST /api/movie`; `POST|GET /api/movie/image/:id` only with
  `DMS_API_URL`. `timesWatched` is changed only by ending a viewing
- Review: `GET|POST /api/movie/:movieId/review`, `DELETE /api/movie/:movieId/review/:reviewId` (only the author). One per user and
  movie
- Viewing: `POST /api/viewing/start` (`{ movieId }`, returns the open one if there is one), `PUT /api/viewing/:id/end`,
  `GET /api/viewing/all`, `GET /api/viewing/:id`. Only the user's own
<!-- [EXAMPLE] end -->
