import { IEntity } from './repositories'

/** One user watching one movie, from start to end */
export interface ViewingEntity extends IEntity {
    movieId: string
    /** the owner, always taken from the token */
    userId: string
    startedAt: Date
    /** null while the viewing is open */
    endedAt: Date | null
}
