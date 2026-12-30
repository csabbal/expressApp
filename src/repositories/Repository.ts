import mongoose from 'mongoose'
import { FindOptions, IEntity, IRepository } from '../types/repositories'
import { component, describe, info, loggedMethod } from '@flowstory/node'

/**
 * This class is the parent class of all class what's task is to take care about the handling
 * of one of the entities in the database
 */
@component({
    name: 'Repository',
    description: 'The base of all repositories',
    // read at every call: the name is known only once the connection is open
    resource: self => ({ kind: 'database', name: self.model.db?.name ?? null, table: self.model.collection?.name })
})
export class Repository<T extends IEntity = IEntity> implements IRepository<T> {

    constructor(protected model: mongoose.Model<T>) { }

    getFindParams(otherFindParams: { filter: string }) {
        const stringFields:string[] = []
        const numberFields:string[] = []
        const filter = otherFindParams.filter
        if (!filter) return {}
       this.model.schema.eachPath((path, schemaType) => {
        if (["_id", "__v"].includes(path)) return

        if (schemaType.instance === "String") {
            stringFields.push(path)
        } else if (schemaType.instance === "Number") {
            numberFields.push(path)
        }
        })

        const orConditions = [
        ...stringFields.map(field => ({
            [field]: { $regex: filter, $options: "i" }
        })),
        ...numberFields.map(field => ({
            $expr: {
            $regexMatch: {
                input: { $toString: `$${field}` },
                regex: filter,
                options: "i"
            }
            }
        }))]

        return { $or: orConditions }
    }

    @loggedMethod('finds the matching documents')
    async find(data?: Partial<T>): Promise<T[]> {
        return await this.model.find(data)
    }

    @loggedMethod('finds documents by text filter, paging and sort')
    async findWithParams(data?: Partial<T> | FindOptions<T>, scope?: Partial<T>): Promise<T[]> {

        const { limit, offset, sort, ...otherFindParams } = data as FindOptions<T>
        const findParams = { ...scope, ...this.getFindParams(otherFindParams as any) }
        const query = this.model.find(findParams as any)

        if (offset) query.skip(offset)
        if (limit) query.limit(limit)
        if (sort) {
            info('sort ' + describe(sort))
            const sortOptions = {} as any as Record<keyof T, string>
            for (const option in sort) {
                const { direction, field } = sort[option]
                sortOptions[field] = direction
            }
            query.sort(sortOptions as any)
        }
        return await query.exec()
    }

    @loggedMethod('finds one matching document')
    async findOne(data: Partial<T>): Promise<T | null> {
        return await this.model.findOne(data)
    }

    @loggedMethod('inserts a document')
    async create(data: T): Promise<T> {
        return await this.model.create(data)
    }

    @loggedMethod('updates one matching document')
    async updateOne(filter: Partial<T>, data: Partial<T>): Promise<T | null> {
        return await this.model.findOneAndUpdate(filter, data, { returnDocument: 'after' })
    }

    @loggedMethod('deletes one matching document')
    async deleteOne(filter: Partial<T>): Promise<T | null> {
        return await this.model.findOneAndDelete(filter)
    }
}
