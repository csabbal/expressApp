import { expect } from 'chai'
import sinon, { SinonStub } from 'sinon'
import { verifyPrivileges } from './verifyPrivileges'

describe('verifyPrivileges', () => {
    const needed = [{ component: 'movie', privilege: 'read' }]
    let res: any
    let next: SinonStub

    const run = (user: any) => verifyPrivileges(needed)({ user } as any, res, next)

    beforeEach(() => {
        res = { status: sinon.stub().returnsThis(), json: sinon.stub() }
        next = sinon.stub()
    })

    it('should call next when the user has the needed privilege', () => {
        run({ id: '1', permissions: [{ component: 'movie', privilege: 'read' }] })
        expect(next.calledOnce).to.be.true
    })

    it('should accept a permission for the "all" component', () => {
        run({ id: '1', permissions: [{ component: 'all', privilege: 'read' }] })
        expect(next.calledOnce).to.be.true
    })

    it('should answer 403 when the privilege or the component does not match', () => {
        const permissions = [{ component: 'movie', privilege: 'write' }, { component: 'file', privilege: 'read' }]
        run({ id: '1', permissions })
        expect(next.called).to.be.false
        expect(res.status.calledOnceWith(403)).to.be.true
    })

    it('should answer 403 when the login gave no permissions', () => {
        run({ id: '1' })
        expect(next.called).to.be.false
        expect(res.status.calledOnceWith(403)).to.be.true
    })

    it('should throw when there is no user on the request', () => {
        expect(() => run(undefined)).to.throw('forbidden')
    })
})
