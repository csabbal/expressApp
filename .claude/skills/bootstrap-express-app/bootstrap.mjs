#!/usr/bin/env node
/**
 * Creates a new app from this template: the way of building, without the examples.
 *
 *   node bootstrap.mjs --dir ../shop-api --name shop-api --description "Products and orders" --login external
 *
 * --login: external (tokens of the oauth service), built-in (own users) or both.
 *
 * Only files that git tracks are copied, so no .env, key, log or build gets into the new app. What is left out:
 *   - the files of the examples, the documents about this template and this skill (see below)
 *   - lines that end with the marker [EXAMPLE], and blocks from "[EXAMPLE] start" to "[EXAMPLE] end"
 *   - the same for [TEMPLATE], and for [BUILT-IN LOGIN] with --login external
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const LEFT_OUT = [
    /^docs\//, /^PRD\//, /^TODO\.md$/,
    /^\.claude\/skills\/bootstrap-express-app\//,
    // [EXAMPLE]
    /^src\/.*\b(movie|review|viewing)[^/]*$/i, /^src\/entities\/schemas\.spec\.ts$/, /^src\/repositories\/index\.spec\.ts$/,
    /^scripts\/seedMovies\.ts$/, /^data\/dump\/mongo-init-dump\/movie\//
]
const BUILT_IN_LOGIN = [/^src\/builtInLogin\//, /^scripts\/seedAuth\.ts$/, /^data\/dump\/mongo-init-dump\/auth\//]
const BUILT_IN_LOGIN_PACKAGES = [
    'bcrypt', 'express-session', 'jsonwebtoken', 'passport-google-oauth20', 'passport-local',
    '@types/express-session', '@types/passport-google-oauth20', '@types/passport-local'
]

const fail = message => {
    console.error(message)
    process.exit(1)
}

const { values } = parseArgs({
    options: { dir: { type: 'string' }, name: { type: 'string' }, description: { type: 'string' }, login: { type: 'string' } }
})
const { dir, name, description, login } = values
if (!dir || !name || !description || !login) fail('--dir, --name, --description and --login are required')
if (!/^[a-z][a-z0-9-]*$/.test(name)) fail('--name must be in kebab-case, e.g. shop-api')
if (!['external', 'built-in', 'both'].includes(login)) fail('--login must be external, built-in or both')
if (/['"`\\\n]/.test(description)) fail('--description must not contain quotes, backslashes or line breaks')

const template = execFileSync('git', ['rev-parse', '--show-toplevel'],
    { cwd: path.dirname(fileURLToPath(import.meta.url)), encoding: 'utf8' }).trim()
const target = path.resolve(dir)
if (fs.existsSync(target) && fs.readdirSync(target).length) fail(`${target} is not empty`)

const hasBuiltInLogin = login !== 'external'
const leftOut = hasBuiltInLogin ? LEFT_OUT : [...LEFT_OUT, ...BUILT_IN_LOGIN]
const markers = hasBuiltInLogin ? ['EXAMPLE', 'TEMPLATE'] : ['EXAMPLE', 'TEMPLATE', 'BUILT-IN LOGIN']

/** Removes the marked lines and blocks, then the empty lines this leaves behind */
function strip(text, file) {
    let open = null
    const kept = text.split('\n').filter(line => {
        const [, marker, edge] = line.match(/\[(EXAMPLE|TEMPLATE|BUILT-IN LOGIN)\](?: (start|end))?(?: -->)?\s*$/) ?? []
        if (!marker || !markers.includes(marker)) return !open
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
    if (!hasBuiltInLogin) {
        delete json.scripts['seed:auth']
        for (const part of BUILT_IN_LOGIN_PACKAGES) {
            delete json.dependencies[part]
            delete json.devDependencies[part]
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
