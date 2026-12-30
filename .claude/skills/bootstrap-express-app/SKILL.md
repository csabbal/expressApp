---
name: bootstrap-express-app
description: Use when the user wants to start a new Node.js/Express REST API or backend, or to generate a new app with its own resources from the expressApp template.
---

# Bootstrap Express App

Creates a new app from this template. It takes over the way of building, never the examples or their database.

## Ask first, if not already known

- **Name** in kebab-case (`shop-api`), and one sentence about **what the app does**
- **Resources**: what it manages, and which of them belong to another one or are a process
- **Login**: `external` (tokens of the `oauth` service; recommended, and needed for files), `built-in` (own users), or `both`
- **Optional parts**, listed in `parts.mjs` next to the script. Name one only if the app needs it; none is chosen without asking
- **Folder**, normally next to `expressApp`. It must be empty, or hold only `PRD/` and its git repository

## Steps

1. **Create it** with the script. Do not copy or clean up files by hand. If the script stops, fix the template, not the copy.

   ```bash
   node <expressApp>/.claude/skills/bootstrap-express-app/bootstrap.mjs \
     --dir <folder> --name <name> --description "<sentence>" --login <external|built-in|both> [--with <part>,<part>]
   ```

2. **Prepare it**, in the new folder:

   ```bash
   [ -d .git ] || git init -b main
   npm install
   cp .env.sample .env
   openssl req -x509 -newkey rsa:2048 -nodes -days 365 -keyout keys/server.key -out keys/server.cert -subj "/CN=localhost"
   ```

   With the built-in login, put the output of `openssl rand -hex 32` into `JWT_SECRET` in `.env`.

3. **Check the empty app**: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`. All four must pass before anything is
   added. Commit it: `[template] created the app from expressApp`.

4. **Add each resource** with the skill `add-resource`, one commit per resource.

5. **Describe the app** in `CLAUDE.md` and `README.md`: its purpose, databases, settings and endpoints.

6. **Start it** and call the new endpoints. Then tell the user what works and what they have to set up themselves, such as the
   client and the permissions in the OAuth service.

Follow "How we work" in `CLAUDE.md`: report every finished step, commit it, and never push.
