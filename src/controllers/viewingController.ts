import { component, loggedMethod } from '@flowstory/node'
import express from 'express'
import { ViewingService } from '../services/viewingService'
import { AppRequest } from '../types/CustomExpress'
import { parsePagingParams } from '../utils/paging'
import { parseViewingStart } from '../utils/viewingInput'

/**
 * This class is about to provide all requests of the viewing related endpoints via viewing service
 */
@component({
    name: 'ViewingController',
    capability: 'viewings',
    description: 'Handles the requests about what the caller watches'
})
export class ViewingController {
    protected static _instance: ViewingController

    constructor(private viewingService: ViewingService) { }

    static getInstance(): ViewingController {
        if (!this._instance) {
            this._instance = new ViewingController(ViewingService.getInstance())
        }
        return this._instance
    }

    /**
     * start answers with the new viewing, or with the one that is already open
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('starts a viewing of the caller')
    public async start(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const userId = (req as AppRequest).user.id
            res.json(await this.viewingService.start(userId, parseViewingStart(req.body)))
        } catch (e) {
            next(e)
        }
    }

    /**
     * end answers with the ended viewing
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('ends a viewing of the caller')
    public async end(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const userId = (req as AppRequest).user.id
            res.json(await this.viewingService.end(userId, req.params.id))
        } catch (e) {
            next(e)
        }
    }

    /**
     * getAll answers with one page of the caller's own viewings, and their totalCount
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one page of own viewings')
    public async getAll(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const userId = (req as AppRequest).user.id
            res.json(await this.viewingService.getAll(userId, parsePagingParams(req.query)))
        } catch (e) {
            next(e)
        }
    }

    /**
     * getById answers with one of the caller's own viewings
     * @param {Request} req
     * @param {Response} res
     * @param {NextFunction} next
     */
    @loggedMethod('answers with one own viewing')
    public async getById(req: express.Request, res: express.Response, next: express.NextFunction) {
        try {
            const userId = (req as AppRequest).user.id
            res.json(await this.viewingService.getById(userId, req.params.id))
        } catch (e) {
            next(e)
        }
    }
}
