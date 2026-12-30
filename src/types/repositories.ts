import { MovieEntity } from "./Movie" // [EXAMPLE]
import { ReviewEntity } from "./Review" // [EXAMPLE]
import { ViewingEntity } from "./Viewing" // [EXAMPLE]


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
    deleteMany(filter: Partial<T>): Promise<number>
    increment(filter: Partial<T>, field: NumericKeys<T>, by?: number): Promise<void>
}

// [EXAMPLE] Remove and add your own domain repository interfaces
export interface IMovieRepository<T extends MovieEntity=MovieEntity> extends IRepository<T> {}
export interface IReviewRepository<T extends ReviewEntity=ReviewEntity> extends IRepository<T> {}
export interface IViewingRepository<T extends ViewingEntity=ViewingEntity> extends IRepository<T> {}

export interface IRepositories {
    // ================================================================
    // [BUSINESS] Add your domain repository types here.
    // When bootstrapping a new app: remove the [EXAMPLE] lines below and add your own.
    // ================================================================
    Movie?: IMovieRepository<MovieEntity> // [EXAMPLE]
    Review?: IReviewRepository<ReviewEntity> // [EXAMPLE]
    Viewing?: IViewingRepository<ViewingEntity> // [EXAMPLE]
}
