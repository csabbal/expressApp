import mongoose from 'mongoose'
import { FindOptions, IEntity, IRepository, NumericKeys } from '../types/repositories'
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

    /**
     * the fields the filter never searches, e.g. secrets that must not be guessable through it
     */
    protected unfilterableFields: string[] = []

    constructor(protected model: mongoose.Model<T>) { }

    getFindParams(otherFindParams: { filter?: string }) {
        const stringFields:string[] = []
        const numberFields:string[] = []
        // the filter is searched for as plain text, so its regex characters are escaped
        const filter = otherFindParams.filter?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        if (!filter) return {}
       this.model.schema.eachPath((path, schemaType) => {
        if (["_id", "__v", ...this.unfilterableFields].includes(path)) return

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

    @loggedMethod('counts the matching documents')
    async count(data?: Partial<T>): Promise<number> {
        return await this.model.countDocuments(data as any)
    }

    @loggedMethod('counts documents by text filter')
    async countWithParams(data?: FindOptions<T>, scope?: Partial<T>): Promise<number> {
        const findParams = { ...scope, ...this.getFindParams({ filter: data?.filter }) }
        return await this.model.countDocuments(findParams as any)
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

    @loggedMethod('deletes all matching documents')
    async deleteMany(filter: Partial<T>): Promise<number> {
        const { deletedCount } = await this.model.deleteMany(filter as any)
        return deletedCount
    }

    /**
     * Adds by to a numeric field of the matching document with $inc, atomically on the server,
     * so concurrent increments are never lost the way a read-modify-write would lose them
     * @param {Partial<T>} filter
     * @param {NumericKeys<T>} field
     * @param {number} by defaults to 1
     */
    @loggedMethod('adds to a number field of one document')
    async increment(filter: Partial<T>, field: NumericKeys<T>, by = 1): Promise<void> {
        await this.model.updateOne(filter as any, { $inc: { [field]: by } } as any)
    }
}
