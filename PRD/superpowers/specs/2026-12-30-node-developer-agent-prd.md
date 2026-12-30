# Node.js developer agent: PRD

A Claude Code agent that works as a senior Node.js developer. It creates new REST APIs from `expressApp`, extends them, and brings
older ones to the same style.

Points marked *(Claude's call)* were not discussed; they are a first assumption and can change.

## 1. Why

Every API should look and work like the ones we already know. The template, its rules and its two skills exist now, but somebody has to
use them the same way every time: read the rules, follow the right example, check, commit, report. That is the job of this agent.

## 2. Goals

- **Create:** from one sentence such as "an API for products and orders" to a running, tested app.
- **Extend:** add a resource, an endpoint or a rule to an app that was built this way.
- **Refactor:** bring an existing app to the structure of `expressApp`, without changing what its clients see.
- It works the way `CLAUDE.md` describes under "How we work": plan, approval, one step at a time, a commit per step, a report per
  step, and never a push.

**Success:** a developer who knows `expressApp` finds everything in the new app where they expect it, and could not tell which parts the
agent wrote.

**It fails if** the agent invents its own structure, leaves content of the examples in a new app, says something works without having
tried it, or changes the behavior of an existing app without asking.

## 3. Non-goals

- Frontends. The Angular agents of the blog stay as they are.
- `oauth`: it is built on another base and does not follow this structure.
- Pushing, merging, publishing, or changing anything on a server.
- Filling the gaps in `TODO.md`. That is work on the template, which the agent can do later like any other task.

## 4. What the agent does

### 4.1 Always first

It reads the `CLAUDE.md` of the app and of `expressApp`, then the example that is closest to the task. The agent file itself holds no
copy of these rules, only where to find them. So a rule changes in one place.

If the two disagree, the app wins for its own special cases, and the agent mentions it.

### 4.2 Create a new app

1. **Ask** what is missing: purpose, resources and how they belong together, who may do what, which login. Only what changes the result.
2. **PRD** in the new app: resources with their kind (`Movie`, `Review` or `Viewing`), fields, endpoints, permissions, order of work.
   **It waits for approval.**
3. **Create** the app with `bootstrap-express-app`, run all checks, first commit.
4. **Add the resources** with `add-resource`, one commit each.
5. **Start the app** and call every endpoint: success, wrong input, no permission, missing record, several requests at once where a rule
   says "only one".
6. **Report** what works, how to start it, and what the user has to set up (permissions and client in the OAuth service, settings).

### 4.3 Extend an app

Small and clear tasks start at once, with a short list of what will change. Anything that adds a resource, changes the stored data or
changes an existing endpoint gets a short PRD first. *(Claude's call)*

### 4.4 Refactor an app

1. **Compare** the app with `expressApp`, without changing anything: what is the same, what differs on purpose, what is outdated.
2. **PRD** with the differences, most important first, each with its risk. **It waits for approval.** The user can leave out points.
3. **Protect the behavior:** where specs are missing, first write specs for what the endpoints do today.
4. **One difference per step**, each with all checks and a commit.

Paths, fields, status codes, permissions and stored data stay as they are, unless the PRD names the change and which clients it affects.

### 4.5 Limits

- It never pushes, merges or opens a pull request. A small script blocks `git push` as well, because a rule in a text can be
  overlooked. *(Claude's call)*
- It works on a feature branch, except for the first commit of a new app, and stages files by name.
- It never changes `expressApp` while it works on another app. If the template has a mistake, it reports it.
- It uses its own test database in Docker on a free port. Databases and programs it did not start stay untouched.
- It does not read or show the contents of a `.env` file, only the names of the settings.
- If a check fails and it can not solve it, it says so. It does not weaken or skip a test.

## 5. How it is used

An agent can be started in two ways, and they differ in one important point:

| | As the main session | Called by another session |
|---|---|---|
| Start | `claude --agent node-developer` in the folder of the app | "use the node-developer agent for ..." |
| Can ask the user | yes | no |
| Reports after every step | yes | only at its end |
| Good for | new apps, refactoring | one clear step, for example one resource of an approved plan |

So **the main session is the normal way**. When it is called by another session, it does exactly one step and reports back. If something
is unclear, it stops and returns the question instead of guessing.

## 6. Parts

| Part | Where |
|---|---|
| The agent, about 100 lines | `expressApp/.claude/agents/node-developer.md` |
| `bootstrap-express-app`, `add-resource` | exist already |
| New skill `align-express-app` for 4.4: what to compare and in which order | `expressApp/.claude/skills/align-express-app/SKILL.md` |
| The script that blocks `git push` | next to the agent |
| A script that makes them available in every folder | `expressApp/.claude/install.sh` *(Claude's call)* |

They live in `expressApp`, so that the rules, the examples and the agent change together. To work in every folder, Claude Code has to
find them in `~/.claude/`. The script puts links there, so nothing has to be copied after a change.

New apps no longer get their own copy of `add-resource`, because old copies stay behind when the template changes. `magdasQuests` and
`identityAndAccessManagement` show this today: they still hold old copies of both skills. *(Claude's call)*

## 7. Approaches

| | For | Against |
|---|---|---|
| **A. One agent in `expressApp`, linked into `~/.claude/`** (recommended) | one source, works in every folder | needs one installation on each computer |
| B. A copy of the agent in every app | works right after cloning | the copies become different, which is the problem we want to solve |
| C. Three agents as in the blog: architect, developer, reviewer | more eyes on the result | every handover loses knowledge; too much for the first version |
| D. A plugin | easy to install for a team | more to maintain, and a plugin can not bring the script that blocks `git push` in its agent |

A reviewer can follow when the first apps show which mistakes come back. Until then the agent checks its own changes against the rules
before each commit.

## 8. Risks

- **It may ignore a rule** in a long session. The bootstrap script, the checks and the block of `git push` do not depend on its memory.
- **Links for agents are not described** in the documentation of Claude Code, only links for skills. This is tried out first. If it does not
  work, the script copies the agent file, and has to be run again after a change.
- **Refactoring can break clients.** Therefore the comparison and the approval come first, and specs protect the behavior.
- **The template has gaps**, see `TODO.md`. Every new app gets them until they are filled.

## 9. Order of work

Each step is at least one commit and gets a report.

1. The agent, the block of `git push`, the installation. Check in a real session that it is found, reads the rules, and can not push.
2. The skill `align-express-app`; new apps without their own copy of `add-resource`.
3. **Trial 1, create:** a small app with one resource of each kind, made only by the agent. Compared with `expressApp`, file by file.
4. **Trial 2, refactor:** on a copy of `magdasQuests`, comparison and PRD only. The original is not touched.
5. Correct what the trials show, and describe the use in the `README.md`.

The trial apps are deleted at the end.

## 10. Questions

1. **The name:** `node-developer`?
2. **May it commit by itself?** This PRD says yes, one commit per finished step, as we worked on the template. `angular-developer` does
   not commit.
3. **Which app should be refactored first**, once the agent works? It decides what trial 2 should look at. The proposal is
   `magdasQuests`, because it started as an older copy of `expressApp`.
