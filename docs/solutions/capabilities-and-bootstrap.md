# Capabilities and the bootstrap script

Approval: **waiting for the user**. It is approved when it is merged into `main`. Plan: step 2 of the PRD in `moULde`.

## What was missing, and why it belongs into the base

- Nobody could look up what the base can do. `TODO.md` named mainly the gaps, so a plan had to start with reading the code.
- The script could not add a solution to some apps and leave it out of others. Kafka will be the first one that needs this.
- It refused a folder with documents, but requirements and plan are written before the app exists.
- It copied two things that a new app should not have: its own `add-resource`, which stays behind when the template changes, and
  **the private key of the template**. The key was found during this work.

## The steps

| Commit | What | Reason |
|---|---|---|
| `ee1ba73` | the script: `--with`, folder with `PRD/`, no keys, no skills; its first tests | the points above |
| `1166e51` | `CAPABILITIES.md` instead of `TODO.md`, with links from `CLAUDE.md` and `README.md` | one place for "can" and "can not" |

## How it works

**`CAPABILITIES.md`** has two parts: what the base can do (where it is, how an app gets it) and what is missing. The gaps are those of
`TODO.md`, checked in the code again. Two were added: lists without a highest `limit`, and Kafka.

**`parts.mjs`** describes each optional part: its marker, files, packages and scripts. What is not chosen is removed, by the same way
that already removed the built-in login. The built-in login is now described there too, so there is one way and not two:

```js
const notChosen = [
    ...(hasBuiltInLogin ? [] : [BUILT_IN_LOGIN]),
    ...Object.entries(PARTS).filter(([part]) => !chosen.includes(part)).map(([, part]) => part)
]
```

The list `PARTS` is empty until the first part is built. An unknown name stops the script before it creates anything.

## How an app uses it

```bash
node .claude/skills/bootstrap-express-app/bootstrap.mjs --dir ../shop-api --name shop-api \
  --description "Products and orders" --login external --with <part>,<part>
```

**Existing apps do not change.** New apps differ in this: no `.claude/skills/`, no `keys/server.*`. The key was always created in the next
step of the skill, so nothing is missing.

## One request from start to end

An app made with `--login built-in`, with a MongoDB of its own. `GET /api/user/all` as `admin`, recorded by FlowStory:

```
HTTP GET /api/user/all                                   200, 69 ms
  UserRepository.findOne              [auth.users]             who is it? checks the token
  UserPermissionsRepository.findOne   [auth.userpermissions]   what may they do?
  UserController.getAllUsers
    UserService.getAllUsers
      UserRepository.find             [auth.users]             reads only id and name
```

The first two calls belong to the built-in login. With the external login they do not exist, because the permissions are in the token.

## Tested

- `node --test .claude/skills/bootstrap-express-app/`: 10 tests. An optional part that exists only in the test is added when chosen, and
  leaves nothing behind when not.
- Three new apps (`external` into a folder with `PRD/`, `built-in`, `both`): specs, types, lint and build pass in each.
- Started: `external` without a database, `built-in` with MongoDB 7. API description, login and list of users answer; without a token 401;
  the examples answer 404.

## Not tested

- A real optional part. The first one is Kafka.
- `both` was not started, and no token of the `oauth` service was used.
- The Docker images were not built. This change does not touch them.

## The key of the template

`keys/server.key` and `keys/server.cert` were tracked in this repository, which is public. `9edfbb6` meant to stop that, but added only
`.gitkeep`. The last commit of this branch takes them out of git; the files stay on the computer, and `.gitignore` keeps them out. A fresh
clone has no key: create one as in `README.md`.

**The old key stays readable in the history**, so it must not protect anything. Create a new one wherever it is used.
