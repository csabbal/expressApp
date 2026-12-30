// node --test .claude/skills/bootstrap-express-app/
// Fast tests of the script: they look at the files of new apps, and install nothing. Every test works in its own temporary folder.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const template = path.resolve(here, '../../..')
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'bootstrap-test-'))
after(() => fs.rmSync(root, { recursive: true, force: true }))

let count = 0
const newFolder = () => path.join(root, `app-${++count}`)

function run(dir, options = {}, script = path.join(here, 'bootstrap.mjs')) {
    const all = { dir, name: 'shop-api', description: 'Products and orders', login: 'external', ...options }
    const args = Object.entries(all).filter(([, value]) => value !== undefined).flatMap(([key, value]) => [`--${key}`, value])
    const { status, stdout, stderr } = spawnSync('node', [script, ...args], { encoding: 'utf8' })
    return { status, output: stdout + stderr }
}

function create(options, dir = newFolder(), script) {
    const { status, output } = run(dir, options, script)
    assert.equal(status, 0, output)
    const files = fs.readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile())
        .map(entry => path.relative(dir, path.join(entry.parentPath, entry.name)))
    return { dir, files, output, read: file => fs.readFileSync(path.join(dir, file), 'utf8') }
}

/** A copy of the files git tracks, with an optional part that exists only in this test */
function templateWithPart() {
    const copy = newFolder()
    const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
        { cwd: template, encoding: 'utf8' }).split('\0').filter(Boolean)
    for (const file of files.filter(file => !file.startsWith('docs/') && fs.existsSync(path.join(template, file)))) {
        fs.mkdirSync(path.dirname(path.join(copy, file)), { recursive: true })
        fs.copyFileSync(path.join(template, file), path.join(copy, file))
    }
    const change = (file, edit) => fs.writeFileSync(path.join(copy, file), edit(fs.readFileSync(path.join(copy, file), 'utf8')))
    change('.claude/skills/bootstrap-express-app/parts.mjs', text => text + `
PARTS.queue = {
    marker: 'QUEUE', description: 'only for this test',
    files: [/^src\\/queue\\//], packages: ['queue-package'], scripts: ['queue:start']
}
`)
    fs.mkdirSync(path.join(copy, 'src/queue'))
    fs.writeFileSync(path.join(copy, 'src/queue/index.ts'), 'export const queue = 1\n')
    change('.env.sample', text => text + '\n# [QUEUE] start\nQUEUE_HOST=localhost\n# [QUEUE] end\n')
    change('src/index.ts', text => `import './queue' // [QUEUE]\n${text}`)
    change('package.json', text => {
        const json = JSON.parse(text)
        json.dependencies['queue-package'] = '^1.0.0'
        json.scripts['queue:start'] = 'node queue'
        return JSON.stringify(json, null, 2) + '\n'
    })
    execFileSync('git', ['init', '-q'], { cwd: copy })
    execFileSync('git', ['add', '-A'], { cwd: copy })
    return path.join(copy, '.claude/skills/bootstrap-express-app/bootstrap.mjs')
}

test('leaves out the examples, the documents of the template and its skills', () => {
    const { files } = create()
    assert.deepEqual(files.filter(file => /movie|review|viewing/i.test(file)), [])
    assert.deepEqual(files.filter(file => /^(docs|PRD|\.claude)\//.test(file)), [])
    assert.ok(!files.includes('CAPABILITIES.md'))
    assert.ok(files.includes('src/index.ts'))
})

test('never copies a key or a certificate', () => {
    const { files } = create()
    assert.deepEqual(files.filter(file => file.startsWith('keys/')), ['keys/.gitkeep'])
})

test('leaves no marker of something that was removed', () => {
    const { dir, files } = create()
    const left = files.filter(file => /\[(EXAMPLE|TEMPLATE|BUILT-IN LOGIN)\]/.test(fs.readFileSync(path.join(dir, file), 'utf8')))
    assert.deepEqual(left, [])
})

test('removes the built-in login with its packages and script for --login external', () => {
    const { files, read } = create()
    const { dependencies, devDependencies, scripts } = JSON.parse(read('package.json'))
    assert.deepEqual(files.filter(file => file.startsWith('src/builtInLogin/')), [])
    assert.ok(!('bcrypt' in dependencies) && !('@types/passport-local' in dependencies))
    assert.ok(!('@types/express-session' in devDependencies))
    assert.ok(!('seed:auth' in scripts) && !('seed:movies' in scripts))
    assert.doesNotMatch(read('.env.sample'), /BUILT_IN_LOGIN|JWT_SECRET/)
})

for (const login of ['built-in', 'both']) {
    test(`keeps and switches on the built-in login for --login ${login}`, () => {
        const { files, read } = create({ login })
        const { dependencies, scripts } = JSON.parse(read('package.json'))
        assert.ok(files.includes('src/builtInLogin/index.ts'))
        assert.ok('bcrypt' in dependencies && 'seed:auth' in scripts)
        assert.match(read('.env.sample'), /^BUILT_IN_LOGIN=true$/m)
        assert.match(read('.env.sample'), login === 'both' ? /^OIDC_ISSUER=/m : /^#OIDC_ISSUER=/m)
    })
}

test('accepts a folder with PRD/ and the git repository of its documents, and does not change them', () => {
    const dir = newFolder()
    fs.mkdirSync(path.join(dir, 'PRD'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'PRD/requirements.md'), '# Requirements\n')
    execFileSync('git', ['init', '-q'], { cwd: dir })
    const { files, read } = create({}, dir)
    assert.equal(read('PRD/requirements.md'), '# Requirements\n')
    assert.deepEqual(files.filter(file => file.startsWith('PRD/')), ['PRD/requirements.md'])
    assert.ok(files.includes('.git/HEAD') && files.includes('package.json'))
})

test('refuses a folder with anything else, and leaves it as it was', () => {
    const dir = newFolder()
    fs.mkdirSync(path.join(dir, 'PRD'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'mine')
    const { status, output } = run(dir)
    assert.equal(status, 1)
    assert.match(output, /notes\.txt/)
    assert.deepEqual(fs.readdirSync(dir).sort(), ['PRD', 'notes.txt'])
})

test('refuses an unknown optional part before it creates anything', () => {
    const dir = newFolder()
    const { status, output } = run(dir, { with: 'nonsense' })
    assert.equal(status, 1)
    assert.match(output, /nonsense/)
    assert.ok(!fs.existsSync(dir))
})

test('adds an optional part only when it is chosen', () => {
    const script = templateWithPart()

    const without = create({}, newFolder(), script)
    assert.ok(!without.files.includes('src/queue/index.ts'))
    assert.doesNotMatch(without.read('package.json'), /queue/)
    assert.doesNotMatch(without.read('.env.sample') + without.read('src/index.ts'), /queue/i)

    const chosen = create({ with: 'queue' }, newFolder(), script)
    assert.ok(chosen.files.includes('src/queue/index.ts'))
    assert.match(chosen.read('package.json'), /"queue-package"/)
    assert.ok('queue:start' in JSON.parse(chosen.read('package.json')).scripts)
    assert.match(chosen.read('.env.sample'), /^QUEUE_HOST=localhost$/m)
    assert.match(chosen.read('src/index.ts'), /import '\.\/queue'/)
})
