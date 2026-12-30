import { MovieEntity } from "./Movie"
import { FileEntity } from "./File"


export interface IEntity {
    id: string
}

/** the fields of T holding a number - the ones increment may change */
export type NumericKeys<T> = { [K in keyof T]-?: T[K] extends number ? K : never }[keyof T] & string

export interface SortOptions<T extends IEntity = IEntity> {
    direction: 'asc' | 'desc'
    field: keyof T
}
export interface FindOptions<T extends IEntity = IEntity> {
    limit?: number
    offset?: number
    filter?: string
    sort?: SortOptions<T>[]
}

export interface PagedResult<T> {
    items: T[]
    totalCount: number
}

export interface IRepository<T extends IEntity = IEntity> {
    find(data?: Partial<T>): Promise<T[]>
    findOne(data: Partial<T>): Promise<T|null>
    create(data: Partial<T>): Promise<T>
    findWithParams(data?: Partial<T> | FindOptions<T>, scope?: Partial<T>): Promise<T[]>
    count(data?: Partial<T>): Promise<number>
    countWithParams(data?: FindOptions<T>, scope?: Partial<T>): Promise<number>
    updateOne(filter: Partial<T>, data: Partial<T>): Promise<T|null>
    deleteOne(filter: Partial<T>): Promise<T|null>
    increment(filter: Partial<T>, field: NumericKeys<T>, by?: number): Promise<void>
}

// [INFRASTRUCTURE]
export interface IFileRepository<T extends FileEntity=FileEntity> extends IRepository<T> {}

// [EXAMPLE] Remove and add your own domain repository interfaces
export interface IMovieRepository<T extends MovieEntity=MovieEntity> extends IRepository<T> {}

export interface IRepositories {
    // [INFRASTRUCTURE]
    File?: IFileRepository<FileEntity>

    // ================================================================
    // [BUSINESS] Add your domain repository types here.
    // When bootstrapping a new app: remove Movie below and add your own.
    // ================================================================
    Movie?: IMovieRepository<MovieEntity> // [EXAMPLE]
}