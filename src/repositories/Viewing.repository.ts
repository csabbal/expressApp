import { component } from '@flowstory/node'
import { ViewingEntity } from '../types/Viewing'
import { Repository } from './Repository'

/**
 * This class is to take care about the handling of viewings in the database
 */
@component({
    name: 'ViewingRepository',
    capability: 'viewings',
    description: 'Reads and writes the viewings'
})
export class ViewingRepository<T extends ViewingEntity = ViewingEntity> extends Repository<T> {}
