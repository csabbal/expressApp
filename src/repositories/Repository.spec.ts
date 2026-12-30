import { expect } from 'chai'
import mongoose from 'mongoose'
import sinon, { SinonSandbox, SinonStub } from 'sinon'
import { Repository } from './Repository'

interface Item { id: string, title: string, secret: string, amount: number }

class ItemRepository extends Repository<Item> {
    protected unfilterableFields = ['secret']
}

describe('Repository', () => {
    const schema = new mongoose.Schema({ id: String, title: String, secret: String, amount: Number })
    let sandbox: SinonSandbox
    let query: { skip: SinonStub, limit: SinonStub, sort: SinonStub, exec: SinonStub }
    let model: Record<string, any>
    let repository: ItemRepository

    beforeEach(() => {
        sandbox = sinon.createSandbox()
        query = { skip: sandbox.stub(), limit: sandbox.stub(), sort: sandbox.stub(), exec: sandbox.stub().resolves([]) }
        model = {
            schema,
            find: sandbox.stub().returns(query),
            countDocuments: sandbox.stub().resolves(3),
            findOneAndUpdate: sandbox.stub().resolves({ id: '1' }),
            findOneAndDelete: sandbox.stub().resolves({ id: '1' }),
            updateOne: sandbox.stub().resolves()
        }
        repository = new ItemRepository(model as any)
    })
    afterEach(() => {
        sandbox.restore()
    })

    describe('findWithParams', () => {
        it('should search the text and number fields, but not an unfilterable one', async () => {
            await repository.findWithParams({ filter: 'jo' })
            const [{ $or }] = model.find.args[0]
            expect($or.map((it: object) => Object.keys(it)[0])).to.deep.equal(['id', 'title', '$expr'])
        })

        it('should take the filter as plain text, not as a pattern', async () => {
            await repository.findWithParams({ filter: 'a(b.*' })
            expect(model.find.args[0][0].$or[0].id.$regex).to.equal('a\\(b\\.\\*')
        })

        it('should keep the scope beside the filter', async () => {
            await repository.findWithParams({ filter: 'jo' }, { id: '7' })
            expect(model.find.args[0][0]).to.include({ id: '7' }).and.to.have.property('$or')
        })

        it('should apply paging and sort', async () => {
            await repository.findWithParams({ limit: 5, offset: 10, sort: [{ field: 'title', direction: 'desc' }] })
            expect(query.limit.calledOnceWith(5)).to.be.true
            expect(query.skip.calledOnceWith(10)).to.be.true
            expect(query.sort.args[0][0]).to.deep.equal({ title: 'desc' })
        })
    })

    describe('count', () => {
        it('should count the documents matching the fields', async () => {
            expect(await repository.count({ title: 'a' })).to.equal(3)
            expect(model.countDocuments.calledOnceWith({ title: 'a' })).to.be.true
        })

        it('should count with the same conditions findWithParams uses', async () => {
            await repository.findWithParams({ filter: 'jo' }, { id: '7' })
            await repository.countWithParams({ filter: 'jo' }, { id: '7' })
            expect(model.countDocuments.args[0][0]).to.deep.equal(model.find.args[0][0])
        })
    })

    it('updateOne should answer with the changed document', async () => {
        await repository.updateOne({ id: '1' }, { title: 'b' })
        expect(model.findOneAndUpdate.args[0]).to.deep.equal([{ id: '1' }, { title: 'b' }, { returnDocument: 'after' }])
    })

    it('increment should add on the server, one by default', async () => {
        await repository.increment({ id: '1' }, 'amount')
        await repository.increment({ id: '1' }, 'amount', -2)
        expect(model.updateOne.args.map((args: any[]) => args[1])).to.deep.equal(
            [{ $inc: { amount: 1 } }, { $inc: { amount: -2 } }])
    })

    it('deleteMany should answer with the number of deleted documents', async () => {
        model.deleteMany = sandbox.stub().resolves({ deletedCount: 4 })
        expect(await repository.deleteMany({ title: 'a' })).to.equal(4)
        expect(model.deleteMany.calledOnceWith({ title: 'a' })).to.be.true
    })
})
