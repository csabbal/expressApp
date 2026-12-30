# Bringing the template up to date: PRD

`expressApp` is the template of all our Node.js REST APIs. This document says what changes so that a new app starts in the
style of the newest ones. The next step, a senior Node.js developer agent that builds on this template, gets its own PRD.

Points marked *(Claude's call)* were not discussed; they are a first assumption and can change.

## 1. Why

Every new API should look and work like the ones we already know. New apps start as a copy of `expressApp`, but since then
`blogExpressApp`, `identityAndAccessManagement`, `oauth` and `dms` have moved on: they log with `@flowstory/node`, and most of
them trust the external login. What is missing or wrong in the template comes back in every new app and is fixed there again.

**A new app gets the way of building, not the content:** the same folders, layers, file names, naming conventions, login,
logging, error handling and test style. It gets no example resource and no example database.

Today this is not so: `bootstrap-express-app` copies everything and removes only `Movie`, so a new app would start with the
learning code and its database. This is a mistake to fix, not something we want.

## 2. Goals

- Three small examples, each with its own job, complete and with specs for every layer: `Movie` (the normal case), `Review`
  (belongs to another resource) and `Viewing` (a process with rules). They live only in `expressApp`.
- The external login is the default. The built-in login (local, Google, signup) stays, as a separate part that is switched on.
- Logging with `@flowstory/node`, as in the newer apps.
- Tests, lint, types and build pass right after cloning, without a `.env` and without a database.
- The documents and the two skills describe what the code really does.

**Success:** a new app made with `bootstrap-express-app` contains no learning code and none of the three examples, passes
all four checks, and a developer who knows `blogExpressApp` finds everything where they expect it.

**It fails if** the examples show a pattern we would not want in a real app, or if an app that uses only the external login
still needs a user database.

## 3. Non-goals

- Changing the apps that already exist. They stay as they are.
- Bringing back anything that is only about blogs (posts, reactions, tags, profiles).
- Another database than MongoDB, or another framework than Express.
- The agent itself.

## 4. What is wrong today

| Problem | Effect |
|---|---|
| `npm test` stops with `database type is unknown` when no database settings exist | no test runs after cloning |
| Built-in tokens never expire: `expiresIn` is written into the token as data, not used as an option | a stolen token stays valid |
| Local login writes the user name and password to the log; the body of every POST is logged as well | passwords in log files |
| Without `JWT_SECRET`, tokens signed with the word `test` are accepted | anyone could make a valid token |
| `scripts/seedAuth.ts` and the database dumps hold users with email addresses and password hashes | copied into every new app |
| `keys/server.key` is in git | every app shares one private key |
| `limit=abc` passes the check in `Movie` | wrong input reaches the database |
| The page count loads all movies and rounds: 9 movies, 4 per page, gives 2 pages instead of 3 | the last page is missing |
| The external login imports the user repository | it can not be used without the user database |
| `bootstrap-express-app` removes only `Movie` | new apps keep the learning code |

## 5. What changes

### 5.1 Tests that run

- The specs get their settings from a small setup file, never from `.env`. *(Claude's call)*
- `npm test` uses the command of `blogExpressApp`, which loads TypeScript correctly and finds specs in every folder.
- The three existing lint errors are fixed.

### 5.2 Learning code

Removed: `TaskType`, `AdditionInMoreSteps`, `SubtractionInMoreSteps`, `TaskFailure`, `TaskSuccess`, `Reward` and `Test`, in every
layer, with the `learning` database, its settings, seed scripts and dumps.

`magdasQuests` has all seven resources in its own version, and its dumps of the learning data are identical. Its three seed
scripts differ a little from ours; the old ones stay in the git history.

### 5.3 Login

Both kinds of login give a route the same two functions, `requireJwt` and `verifyPrivileges`, imported from one place. A route
does not know how the user logged in.

| | External login | Built-in login |
|---|---|---|
| Contains | checking the tokens of the `oauth` service | local login, Google login, signup, users, permissions |
| On when | `OIDC_ISSUER` and `OIDC_AUDIENCE` are set | `BUILT_IN_LOGIN=true` *(name: Claude's call)* |
| Permissions come from | the token | the `auth` database, read at every request as today |
| Needs a database | no | yes, `auth` |

- Both can be on together, as today. If neither is on, the app stops at startup with a clear message.
- `verifyPrivileges` looks only at the permissions of the current user. Each login is responsible for filling them in. An
  external token without permissions therefore gets 403, and no database is asked.
- Everything of the built-in login lives in one folder, `src/builtInLogin/`, with the same layers inside. Nothing outside
  imports from it, except one place that loads it when it is switched on. An app that never needs it deletes the folder and
  that one place.
- When it is off, its endpoints do not exist, its database is not opened, and its settings are not needed.
- Google login is only active when its client ID and secret are set, so local login works without them. *(Claude's call)*

Fixed on the way: tokens expire after 12 hours, as was intended; `JWT_SECRET` is required when the built-in login is on;
passwords are never logged; the seed data contains only invented users.

### 5.4 Logging

As in `blogExpressApp`, with the same package file in `vendor/`:

- `initFlowStory` and `flowStoryMiddleware` in `src/index.ts`; our Winston logger and `asyncLocalStorage` are removed.
- `@component` on every controller, service and repository; `@loggedMethod('<what it does>')` on every public async method.
- `.gitignore` allows `vendor/*.tgz`.

### 5.5 General parts from the newer apps

- `count` and `increment` in the base repository, and no more `MovieEntity` in it.
- Paging: `limit` and `offset` must be whole numbers of 0 or more, otherwise 400. A list answers `{ items, totalCount }`, as in
  `identityAndAccessManagement`.
- `ForbiddenError` (403).
- The package versions of the template stay; they are newer than those of `blogExpressApp`, for example Mongoose 9.
- The rule "same behavior on several resources" (a shared ancestor class) goes into `CLAUDE.md`.

### 5.6 Files

Files go to the DMS through `DmsClient`, as in `blogExpressApp`. Local storage, `sharp`, the `File` entity and the `general`
database are removed.

- **The DMS accepts only tokens of the external login.** With only the built-in login, file upload can not work.
- So the file endpoints and the movie image exist only when `DMS_API_URL` is set. *(Claude's call)* In `blogExpressApp` a
  missing address stops the app, but a template should also start without a DMS.

### 5.7 The examples

**Movie** shows the normal case. Needs `movie:read` or `movie:write`.

| Endpoint | Does |
|---|---|
| `GET /api/movie/all` | one page, with `limit`, `offset`, `filter`, `sort` |
| `GET /api/movie/:id` | one movie, 404 if there is none |
| `POST /api/movie` | creates, 400 on wrong input |
| `PUT /api/movie/:id` | changes, 400 or 404 |
| `DELETE /api/movie/:id` | deletes the movie with its reviews and viewings |
| `POST` and `GET /api/movie/image/:id` | the image, stored in the DMS |

`/list` and `/pageCount` are removed; `/all` does the work of both. A movie also has `timesWatched`, which clients can read but
never write.

**Review** shows what `Movie` can not: a resource under another one, data that belongs to a user, and a uniqueness rule. Needs
`review:read` or `review:write`. Fields: `id`, `movieId`, `userId`, `rating` (1 to 5), `text`, `createdAt`.

| Endpoint | Does |
|---|---|
| `GET /api/movie/:movieId/review` | one page, the newest first, 404 if there is no such movie |
| `POST /api/movie/:movieId/review` | writes a review; 409 if this user already has one for the movie |
| `DELETE /api/movie/:movieId/review/:reviewId` | only the author, 403 for anyone else |

`userId` always comes from the token, never from the body. The unique rule is an index in the database, so two requests at the
same moment can not both succeed.

**Viewing** shows a process: a user watches a movie. It keeps what the learning code showed (`test/start`, `test/:id/end`): an
action instead of plain create or update, a record with a state, a service that uses another service, and records that only
their owner sees. Needs `viewing:read` or `viewing:write`. Fields: `id`, `movieId`, `userId`, `startedAt`, `endedAt` (`null` while
it is open).

| Endpoint | Does |
|---|---|
| `POST /api/viewing/start` | starts a viewing of `movieId`, or returns the one already open; 404 if there is no such movie |
| `PUT /api/viewing/:id/end` | ends it and raises `timesWatched` of the movie; 409 if it has already ended |
| `GET /api/viewing/all` | one page of the user's own viewings, the newest first |
| `GET /api/viewing/:id` | one of the user's own viewings |

- Someone else's viewing answers 404, so nobody learns that it exists. `Review` answers 403 instead, because reviews are public.
- A user has at most one open viewing per movie, and a viewing ends only once, also when two requests come at the same moment.
- `ViewingService` calls `MovieService`, never the movie repository. So that the two do not need each other in a circle,
  `MovieService` deletes reviews and viewings through their repositories. *(Claude's call)*

For all three: input is checked in one file per resource (`src/utils/movieInput.ts`, as `tagInput.ts` in the blog), answers contain only
chosen fields (never `_id` or `__v`), and Swagger describes every endpoint. Each layer has a spec that covers success, empty and
error cases.

### 5.8 Documents, skills and repository

- `CLAUDE.md`, `README.md` and `.env.sample` are rewritten to match, including the logging rules. `CLAUDE.md` also describes the
  three ways of building, so that they are known in a new app, where the examples are gone.
- `add-resource`: adds input checking, choosing the database, logging, and a spec for every layer. It asks which kind
  the resource is, and follows `Movie`, `Review` or `Viewing` accordingly.
- `bootstrap-express-app`: removes `Movie`, `Review`, `Viewing`, their database and seeds; asks which login is needed and deletes
  `src/builtInLogin/` if it is not; does not copy `.env`, `keys`, `logs`, `node_modules` or `build`.
- `keys/` is no longer tracked; the README says how to create a key, as in `dms`. The old key stays in the git history, so it
  must not be used for anything real.
- The generated `docs/` folder is created again. *(Claude's call)*

## 6. Approaches

| | For | Against |
|---|---|---|
| **A. Update `expressApp`, keep `Movie`, add `Review` and `Viewing`** (chosen) | one source to copy, small and complete | some work is done a second time, here |
| B. Leave `expressApp`, let the agent copy from `blogExpressApp` | no work now | the agent has to separate blog code from the pattern every time |
| C. Make a new template out of `blogExpressApp` | newest code at once | no built-in or Google login, and all the blog code has to be removed |

The learning code was considered as further examples. Most of it repeats the pattern of `Movie`, and it has no
specs here. It also shows a few ways of building that `Movie` and `Review` do not, such as an endpoint that starts or ends
something. `Viewing` keeps these.

## 7. Risks

- **Next.js apps.** `nextjs-dashboard` belongs to the Next.js apps and plays no part in this template, so `expressApp` keeps no
  endpoints for it. Its movie and learning pages call endpoints that change or go away here, and will not work with the new
  version until they are adapted. `magdasQuests` offers the learning endpoints. `magdasQuestsNextApp` names `expressApp` as its
  backend in its documents.
- **The `oauth` README** says it uses the user database of `expressApp`. Since its last commit it takes permissions from the IAM
  service. The database itself is not deleted by this work.
- **Mongoose 9 with `@flowstory/node`.** The other apps use version 8. Checked right after the logging step.
- **Expiring tokens.** Built-in tokens issued before the change have no end date. Changing `JWT_SECRET` ends them.

## 8. Order of work

Each step is at least one commit on `feature/template-update` and leaves tests, lint, types and build passing.

1. Tests, lint and setup file (5.1)
2. Remove the learning code (5.2)
3. Separate the logins and fix their bugs (5.3)
4. Logging (5.4)
5. General parts (5.5) and files (5.6)
6. `Movie`, `Review` and `Viewing` (5.7)
7. Documents, skills, keys and seed data (5.8)

**Final check:** make a throwaway app with `bootstrap-express-app`, once with each login, run the four checks in it, start it
with Docker, and call its endpoints.

## 9. What came out differently

- The built-in login is connected in more than one place: besides `src/index.ts`, a few lines in Swagger, the specs and the settings
  belong to it. All of them carry the marker `[BUILT-IN LOGIN]`, and the bootstrap removes them.
- `bootstrap-express-app` got a script that copies only the files git tracks and removes the examples by their markers. Doing this by
  hand was the reason why content of the template stayed in new apps.
- The two skills moved to `.claude/skills/<name>/SKILL.md`, the layout Claude Code reads. As single files they were not found.
- `CLAUDE.md` also got the way of working: step by step after an approved plan, a commit per step, no push, a report per step.
- Found and fixed on the way: `GOOGLE_CLIENT_SECRET` was published on the Swagger page, the password of the database was written to
  the log, a `(` in the filter of a list caused an error, and the production container started without any settings.
- Built-in tokens issued before the change end too: a token older than 12 hours is refused.
