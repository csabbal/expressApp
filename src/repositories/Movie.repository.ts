import { component } from '@flowstory/node'
import { MovieEntity } from '../types/Movie'
import { Repository } from './Repository'

/**
 * This class is to take care about the handling of movies in the database
 */
@component({
    name: 'MovieRepository',
    capability: 'movies',
    description: 'Reads and writes the movies'
})
export class MovieRepository<T extends MovieEntity = MovieEntity> extends Repository<T> {
    protected unfilterableFields = ['id', 'image', 'timesWatched']
}
