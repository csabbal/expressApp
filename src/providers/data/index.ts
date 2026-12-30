import "reflect-metadata"
import dotenv from 'dotenv'
import MongoDataSource from './MongoDataSource'
import { DataSource } from './DataSource'
import { DatabaseProperties } from "../../types/Database"
import mongoose, {Mongoose, Connection} from "mongoose"

dotenv.config()

/**
 * This factory class is to take care about the creation of DataSources
 */
export class DataSourceFactory {

    constructor(protected data: DatabaseProperties, protected ODM: Mongoose) {}

    create(): DataSource {
        switch (this.data.type) {
            case 'mongo':
                return new MongoDataSource(this.data, this.ODM)
            default:
                throw new Error('database type is unknown')
        }
    }
}

/**
 * Every database the app talks to is registered here, uniformly, by name -
 * there is no "the primary one" special case, just entries in this map. Add a
 * new database by adding a new entry, nothing else in this file changes.
 * (The built-in login registers its own database, see builtInLogin/dataSource.ts.)
 *
 * Built at module load, not lazily: entity schema files (Movie/File/...) call
 * getConnection(name) and register models on it eagerly at import time. ES
 * module imports fully resolve before src/index.ts's own body - its
 * initDataSource calls included - ever runs, so every DataSource's Connection
 * object has to exist by then regardless.
 */
const dataSourceProperties: Record<string, DatabaseProperties> = {
    // [EXAMPLE] backs the Movie resource
    movie: {
        type: process.env.MOVIE_DB_TYPE,
        host: process.env.MOVIE_DB_HOST,
        port: process.env.MOVIE_DB_PORT,
        user: process.env.MOVIE_DB_USERNAME,
        password: process.env.MOVIE_DB_PASSWORD,
        database: process.env.MOVIE_DB_DATABASE
    },
    general: {
        type: process.env.GENERAL_DB_TYPE,
        host: process.env.GENERAL_DB_HOST,
        port: process.env.GENERAL_DB_PORT,
        user: process.env.GENERAL_DB_USERNAME,
        password: process.env.GENERAL_DB_PASSWORD,
        database: process.env.GENERAL_DB_DATABASE
    }
}

export const dataSources: Record<string, DataSource> = {}

/**
 * Adds a database under the given name. create() constructs the DataSource, which creates its
 * Connection immediately (see MongoDataSource's constructor), so models can be registered on it
 * right away. It is opened later, by initDataSource.
 */
export function registerDataSource(name: string, properties: DatabaseProperties): DataSource {
    const dataSource = new DataSourceFactory(properties, mongoose).create()
    dataSource.setConnectionString()
    dataSources[name] = dataSource
    return dataSource
}

for (const name in dataSourceProperties) {
    registerDataSource(name, dataSourceProperties[name])
}

export function getConnection(name: string): Connection {
    return dataSources[name].getConnection()
}

/**
 * Connects a registered DataSource by name. Called once per database from
 * src/index.ts at boot - all of them treated the same way - so bad config on
 * any one fails startup fast instead of silently surfacing on the first
 * request, and each gets its command logging attached.
 */
export async function initDataSource(name: string): Promise<Connection> {
    const dataSource = dataSources[name]
    if (!dataSource) throw new Error(`unknown data source: ${name}`)
    return await dataSource.buildDataSource()
}
