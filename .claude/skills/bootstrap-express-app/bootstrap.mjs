#!/usr/bin/env node
/**
 * Creates a new app from this template: the way of building, without the examples.
 *
 *   node bootstrap.mjs --dir ../shop-api --name shop-api --description "Products and orders" --login external
 *
 * --login: external (tokens of the oauth service), built-in (own users) or both.
 * --with: optional parts, separated by commas. They are listed in parts.mjs.
 *
 * The folder must be new or empty, or hold only the documents that were written before: PRD/ and their git repository.
 *
 * Only files that git tracks are copied, so no .env, log or build gets into the new app. What is left out:
 *   - keys and certificates, the files of the examples, the documents about this template and its skills (see below)
 *   - lines that end with the marker [EXAMPLE], and blocks from "[EXAMPLE] start" to "[EXAMPLE] end"
 *   - the same for [TEMPLATE], and for the marker, files, packages and scripts of every part that was not chosen
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { BUILT_IN_LOGIN, PARTS } from './parts.mjs'

const LEFT_OUT = [
    /^docs\//, /^PRD\//, /^CAPABILITIES\.md$/,
    // the skills are used from the template, a copy would stay behind when they change
    /^\.claude\/skills\//,
    // every app creates its own
    /^keys\/(?!\.gitkeep$)/,
    // [EXAMPLE]
    /^src\/.*\b(movie|review|viewing)[^/]*$/i, /^src\/entities\/schemas\.spec\.ts$/, /^src\/repositories\/index\.spec\.ts$/,
    /^scripts\/seedMovies\.ts$/, /^data\/dump\/mongo-init-dump\/movie\//
]
// may be in the folder already
const KEPT = ['.git', 'PRD']

const fail = message => {
    console.error(message)
    process.exit(1)
}

const { values } = parseArgs({
    options: {
        dir: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' }, login: { type: 'string' },
        with: { type: 'string', default: '' }
    }
})
const { dir, name, description, login } = values
if (!dir || !name || !description || !login) fail('--dir, --name, --description and --login are required')
if (!/^[a-z][a-z0-9-]*$/.test(name)) fail('--name must be in kebab-case, e.g. shop-api')
if (!['external', 'built-in', 'both'].includes(login)) fail('--login must be external, built-in or both')
if (/['"`\\\n]/.test(description)) fail('--description must not contain quotes, backslashes or line breaks')
const chosen = values.with.split(',').map(part => part.trim()).filter(Boolean)
const unknown = chosen.filter(part => !Object.hasOwn(PARTS, part))
if (unknown.length) {
    const known = Object.entries(PARTS).map(([part, { description }]) => `\n  ${part}: ${description}`).join('')
    fail(`--with: unknown part ${unknown.join(', ')}. ${known ? `There is:${known}` : 'There are no optional parts yet.'}`)
}

const template = execFileSync('git', ['rev-parse', '--show-toplevel'],
    { cwd: path.dirname(fileURLToPath(import.meta.url)), encoding: 'utf8' }).trim()
const target = path.resolve(dir)
const inTheWay = fs.existsSync(target) ? fs.readdirSync(target).filter(entry => !KEPT.includes(entry)) : []
if (inTheWay.length) fail(`${target} may only contain ${KEPT.join(' and ')}, but has: ${inTheWay.join(', ')}`)

const hasBuiltInLogin = login !== 'external'
const notChosen = [
    ...(hasBuiltInLogin ? [] : [BUILT_IN_LOGIN]),
    ...Object.entries(PARTS).filter(([part]) => !chosen.includes(part)).map(([, part]) => part)
]
const leftOut = [...LEFT_OUT, ...notChosen.flatMap(part => part.files)]
const markers = ['EXAMPLE', 'TEMPLATE', ...notChosen.map(part => part.marker)]
const markerPattern = new RegExp(`\\[(${markers.join('|')})\\](?: (start|end))?(?: -->)?\\s*$`)

/** Removes the marked lines and blocks, then the empty lines this leaves behind */
function strip(text, file) {
    let open = null
    const kept = text.split('\n').filter(line => {
        const [, marker, edge] = line.match(markerPattern) ?? []
        if (!marker) return !open
        if (edge === 'start') open ??= marker
        else if (edge === 'end' && open === marker) open = null
        return false
    })
    if (open) fail(`${file}: the block [${open}] has no end`)
    const result = kept.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
    return /\.[jt]s$/.test(file) ? result.replace(/\n\n(\s*[}\])])/g, '\n$1') : result
}

const isText = buffer => !buffer.includes(0)
const files = execFileSync('git', ['ls-files', '-z'], { cwd: template, encoding: 'utf8' }).split('\0').filter(Boolean)
for (const file of files.filter(file => !leftOut.some(pattern => pattern.test(file)))) {
    const from = path.join(template, file)
    const to = path.join(target, file)
    fs.mkdirSync(path.dirname(to), { recursive: true })
    const content = fs.readFileSync(from)
    const mustStrip = isText(content) && content.length && !file.startsWith('data/dump/')
    fs.writeFileSync(to, mustStrip ? strip(content.toString(), file) : content, { mode: fs.statSync(from).mode })
}

const rewrite = (file, change) => {
    const to = path.join(target, file)
    const before = fs.readFileSync(to, 'utf8')
    const after = change(before)
    if (after === before) fail(`${file}: nothing to change, does the template look different now?`)
    fs.writeFileSync(to, after)
}

rewrite('package.json', text => {
    const json = { ...JSON.parse(text), name, version: '0.0.1', description }
    delete json.scripts['seed:movies']
    for (const { packages, scripts } of notChosen) {
        for (const script of scripts) delete json.scripts[script]
        for (const name of packages) {
            delete json.dependencies[name]
            delete json.devDependencies[name]
        }
    }
    return JSON.stringify(json, null, 2) + '\n'
})
// the same package versions as the template; npm install removes what is not needed
rewrite('package-lock.json', text => text.replaceAll('"name": "expressapp"', `"name": "${name}"`))
rewrite('ecosystem.json', text => text.replace('express-app', name))
rewrite('src/index.ts', text => text
    .replace("app: 'express-app'", `app: '${name}'`)
    .replace(/description: '.*'/, `description: '${description}'`))
for (const file of ['CLAUDE.md', 'README.md']) {
    rewrite(file, text => text.replace(/^# .*$/m, `# ${name}\n\n${description}`).replaceAll('express-app', name))
}
if (login === 'built-in') {
    rewrite('.env.sample', text => text.replace(/^OIDC_/gm, '#OIDC_'))
}
if (hasBuiltInLogin) {
    rewrite('.env.sample', text => text.replace('BUILT_IN_LOGIN=false', 'BUILT_IN_LOGIN=true').replace('#JWT_SECRET=', 'JWT_SECRET='))
}

console.log(`Created ${target}\nNext: npm install, a key and a .env as in its README.md, then npm test, npm run lint, npm run build`)
