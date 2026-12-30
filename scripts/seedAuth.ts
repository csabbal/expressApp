import bcrypt from 'bcrypt'
import dotenv from 'dotenv'
import { MongoClient } from 'mongodb'
import { v4 as uuidv4 } from 'uuid'

dotenv.config()

/**
 * Invented users for development. Their passwords are written here on purpose, so never seed a
 * database that anybody else can reach.
 */
const accounts = [
    {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'admin',
        fullName: 'Example Admin',
        email: 'admin@example.com',
        password: 'admin-password',
        permissions: [['all', 'read'], ['all', 'write']]
    },
    {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'user',
        fullName: 'Example User',
        email: 'user@example.com',
        password: 'user-password',
        permissions: [
            ['movie', 'read'], // [EXAMPLE]
            ['review', 'read'], ['review', 'write'], // [EXAMPLE]
            ['viewing', 'read'], ['viewing', 'write'], // [EXAMPLE]
            ['file', 'read']
        ]
    }
]

/** Every permission has one record, which the users share */
const permissionIds = new Map<string, string>()
function toPermission([component, privilege]: string[]) {
    const key = `${component}:${privilege}`
    if (!permissionIds.has(key)) permissionIds.set(key, uuidv4())
    return { id: permissionIds.get(key), component, privilege }
}

async function createDocuments() {
    const users = await Promise.all(accounts.map(async ({ id, name, fullName, email, password }) => ({
        id, name, fullName, email, jwtSecureCode: uuidv4(), password: await bcrypt.hash(password, 10)
    })))
    const userPermissions = accounts.map(({ id, permissions }) => ({
        id: uuidv4(), userId: id, permissions: permissions.map(toPermission)
    }))
    const permissions = [...permissionIds].map(([key, id]) => {
        const [component, privilege] = key.split(':')
        return { id, component, privilege }
    })
    return { users, userPermissions, permissions }
}

async function seed() {
    if (!process.argv.includes('--yes')) {
        console.error('This will DELETE ALL documents in auth.users/permissions/userpermissions and re-seed them.')
        console.error('Re-run with --yes to confirm, e.g. npm run seed:auth -- --yes')
        process.exit(1)
    }

    const {
        AUTH_DB_HOST: host = 'localhost',
        AUTH_DB_PORT: port = '27017',
        AUTH_DB_USERNAME: user,
        AUTH_DB_PASSWORD: password,
        AUTH_DB_DATABASE: database = 'auth'
    } = process.env

    const client = new MongoClient(`mongodb://${user}:${password}@${host}:${port}`)
    await client.connect()
    const db = client.db(database)

    const { users, userPermissions, permissions } = await createDocuments()
    const collections: [string, unknown[]][] = [
        ['permissions', permissions],
        ['userpermissions', userPermissions],
        ['users', users]
    ]

    for (const [name, docs] of collections) {
        const collection = db.collection(name)
        const { deletedCount } = await collection.deleteMany({})
        console.log(`${name}: deleted ${deletedCount} existing document(s).`)
        const { insertedCount } = await collection.insertMany(docs as object[])
        console.log(`${name}: inserted ${insertedCount} document(s).`)
    }

    await client.close()
}

seed()
    .then(() => process.exit(0))
    .catch(err => {
        console.error('Failed to seed auth:', err)
        process.exit(1)
    })
