import { DatabaseProperties } from "../../types/Database"
import { logger } from '@flowstory/node'
import {Mongoose, Connection} from "mongoose"

/**
 *  This class is the base of the any DataSource in the database
 *  in an ideal case it must be initialized only one time
 */
export abstract class DataSource {
    protected connectionString:string
    protected connection!: Connection
    constructor(protected data:DatabaseProperties, protected ODM: Mongoose) {
        logger.info(`${data.type} database: ${data.database}`)
    }

    // a method to set the custom logging
    setLogging():void { }

    // a method to assemble a connectionString from the field data
    setConnectionString():void {
        this.connectionString = JSON.stringify(this.data)
     }

    // returns the underlying Connection, created up front by the subclass constructor
    getConnection(): Connection {
        return this.connection
    }

    // a method to crate a connection to the dabatase
    async connectoToDatabase() {}

    // a builder method to setup the Data Source to use
    async buildDataSource(): Promise<Connection> {
        this.setConnectionString()
        await this.connectoToDatabase()
        this.setLogging()
        return this.connection
    }
}
