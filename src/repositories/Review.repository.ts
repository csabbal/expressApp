import { component } from '@flowstory/node'
import { ReviewEntity } from '../types/Review'
import { Repository } from './Repository'

/**
 * This class is to take care about the handling of reviews in the database
 */
@component({
    name: 'ReviewRepository',
    capability: 'reviews',
    description: 'Reads and writes the reviews'
})
export class ReviewRepository<T extends ReviewEntity = ReviewEntity> extends Repository<T> {}
