import { component } from '@flowstory/node'
import { FileEntity } from '../types/File'
import { Repository } from './Repository'

/**
 * This class is to take care about the handling of uploaded file metadata in the database
 */
@component({
    name: 'FileRepository',
    capability: 'file-storage',
    description: 'Reads and writes the file records'
})
export class FileRepository<T extends FileEntity = FileEntity> extends Repository<T> {}
