---
name: add-resource
description: Use when the user wants to add a new entity, resource, or endpoints to an Express app built on the expressApp template.
---

# Add Resource

Adds one resource in every layer, with specs, in the style of the examples in the template. `CLAUDE.md` holds the rules; this is the
order of work.

## Ask first, if not already known

- **Name** (`Product`) and **fields**: type, required or not, limits. Which fields may a client write, which only the server?
- **Kind**, which decides the example to follow. Propose one with a reason:

| Kind | Follow | Typical |
|---|---|---|
| Normal | `Movie` | a catalog that everybody with the permission manages |
| Belongs to something | `Review` | comments, items of an order; has a parent and often an author |
| Process | `Viewing` | something that starts, has a state and ends |

- **Database**: an existing one from `src/providers/data/index.ts`, or a new one
- **Who may do what**: only the owner? May others see that it exists (403) or not (404)?

## Find the example

The files are in this project if it is the template itself, otherwise in `../expressApp`. If that folder does not exist, ask the user
where the template is. **Read all files of the chosen example, with their specs, before writing.** Copy the way of building, not the
content.

## Files, for a resource `Product`

Write the spec of a layer before the layer itself.

| File | Watch out for |
|---|---|
| `src/types/Product.ts` | the entity, the input type (only what a client may write), limits, sortable fields |
| `src/utils/productInput.ts` | only `src/utils/input.ts` and `src/utils/paging.ts` as building blocks; add a missing check there |
| `src/entities/Product.schema.ts` | `getConnection('<database>')`; a unique index on `id` and for every "only one" rule; an index for the list query |
| `src/repositories/Product.repository.ts` | `@component`; `unfilterableFields` for ids and secrets; own queries only if `Repository` can not do it |
| `src/services/productService.ts` | `getInstance()`, `toView`, 404 for missing records, `@loggedMethod` on every public method |
| `src/controllers/productController.ts` | check the input, call one service method, `next(e)` |
| `src/routes/product.ts` | `requireJwt`, `verifyPrivileges`, a Swagger description of every endpoint with its error answers |

A spec belongs next to the input, service and controller file, and next to a repository with its own queries. The unique indexes
that a service relies on get a spec too (`src/entities/schemas.spec.ts` in the template).

## Register it

Look for the `[BUSINESS]` comments:

- `src/types/repositories.ts`: `IProductRepository`, and the entry in `IRepositories`
- `src/repositories/index.ts`: create it in the `switch` of its database, export `productRepository`
- `src/routes/index.ts`: mount the router; a child (`/order/:orderId/item`) before its parent (`/order`)
- `src/routes/swagger.ts`: the tag
- `src/index.ts`: the capability used in `@component`

A new database also needs an entry in `src/providers/data/index.ts`, the six `<NAME>_DB_*` settings in `.env.sample`, `.env` and
`testSetup.js`, and a `switch` in `src/repositories/index.ts`.

If the parent of this resource can be deleted, its service deletes the children through their repository.

## Finish

1. `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`: all must pass.
2. Start the app and call every new endpoint: success, wrong input, missing record, a user without the permission. For a rule about "only
   one", send several requests at the same moment.
3. Add the endpoints to `CLAUDE.md`, and tell the user which permissions have to be created (`product:read`, `product:write`).
4. Commit: `[product] added ...`.
