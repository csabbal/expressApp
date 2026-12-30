# TODO: what a strong base should know

`expressApp` is the base of every new REST API, so what is missing here is missing everywhere. This list says what a base app needs,
what it can do already, and what comes next. Every point was checked in the code on 2026-12-30.

A point is done when it has specs, is described in `CLAUDE.md` or `README.md`, and a new app made with `/bootstrap-express-app` has it.

## 1. Before an app goes to production

**Security**

- [ ] **Hide internal errors.** An unexpected error (500) sends its own message to the client, which can reveal details of the
      database. Send a general text with the `FlowStory-Request-Id`; the details belong in the log
- [ ] **Keep personal data out of the log.** Every answer of the database is logged at level `info`. Log only its size and duration,
      the content only at `debug`
- [ ] **Limit the attempts to log in and sign up.** Passwords can be guessed without any limit today
- [ ] **Allow only known websites (CORS).** Every website may call the API now. Read the allowed addresses from a setting
- [ ] **Security headers** (`helmet`), tested together with the Swagger page
- [ ] **Check the type of uploaded files.** Only the size and the number are limited

**Operation**

- [ ] **Health endpoints:** one for "the app runs", one for "the databases are connected", without a token
- [ ] **Clean shutdown:** on `SIGTERM` finish the open requests, then close the databases. An update can cut off requests now
- [ ] **Check all settings at startup** and name every missing one. Only the login does this now
- [ ] **Safer container:** do not run as `root`, leave out development packages, fix the version of MongoDB (`latest` now), add a
      health check
- [ ] **Accept every database password.** Characters such as `@` or `/` break the connection address, because they are not encoded

## 2. So that quality stays

- [ ] **Checks on GitHub:** tests, types, lint and build for every pull request
- [ ] **Check the bootstrap too:** create a new app with each login and run its checks. This found real mistakes when done by hand
- [ ] **Tests with a real database** for the rules the database decides: one review per user, one open viewing, counting once
- [ ] **A lower limit for test coverage**, so that it can not get worse unnoticed
- [ ] **Move test and build tools to `devDependencies`** (`sinon`, `nodemon`, `ts-loader`, ...), and remove unused packages (`i`)
- [ ] **Automatic updates of packages.** `npm audit` reports 2 moderate problems now, both in `typedoc`, a development tool

## 3. What many apps need sooner or later

- [ ] **Changing existing data:** one way to write, run and record migrations. `blogExpressApp` has single scripts for this
- [ ] **Several changes together or none** (transactions). Deleting a movie and its reviews can stop halfway now
- [ ] **Two people edit the same thing:** today the last one wins silently. Send a version, answer 409 if it is old
- [ ] **`createdAt`, `updatedAt` and who did it** on every entity, in the base repository
- [ ] **Work in the background and on a schedule**, for example sending e-mail
- [ ] **Calling other services:** retry, time limit and a clear error in one place, as `DmsClient` does for the DMS
- [ ] **Built-in login:** forgotten password, changing the password, ending a stolen token

## 4. To decide

- [ ] **Version in the address** (`/api/v1`)? Helps when apps we do not control use the API; otherwise it is extra work
- [ ] **Fast search:** the filter of a list reads every record. Fine for thousands, not for millions
- [ ] **`strict` in TypeScript:** finds more mistakes, but existing code needs many small changes

## Done

- [x] Layers with one example for each way of building: `Movie`, `Review`, `Viewing`
- [x] External login, and a separate built-in login (local, Google) that can be switched on
- [x] Permissions per endpoint
- [x] Input checks, public fields only, one form for lists, errors 400, 401, 403, 404 and 409
- [x] Rules that hold when two requests come at the same moment
- [x] Logging of whole requests with `@flowstory/node`, without passwords and tokens
- [x] Several databases, each with its own settings
- [x] Files in the DMS
- [x] Swagger that shows only what is switched on
- [x] Specs for every layer, which need no settings and no database
- [x] Docker for development and production
- [x] New apps from a script, without example content
