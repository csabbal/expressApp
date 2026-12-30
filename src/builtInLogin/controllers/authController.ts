import express, { NextFunction, Request, Response } from 'express'
import { AuthService } from '../services/authService'
import { UserEntity } from '../types/User'
import { component, loggedMethod } from '@flowstory/node'

/**
 * This class is about to provides all requests of the authentication related endpoints via auth service 
 */
@component({
    name: 'AuthController',
    capability: 'login',
    description: 'Handles the requests about logging in'
})
export class AuthController {
    protected static _instance: AuthController
    constructor(private authService: AuthService) { }

    /**
     * This mehtod ensure that this class can work as a singleton
     * @returns 
     */
    static getInstance(): AuthController {
        if (!this._instance) {
            this._instance = new AuthController(AuthService.getInstance())
        }
        return this._instance
    }

    /**
     * This callback function call the user service callback with the user conteined by the request
     * @param {Request} req 
     * @param {Response} res 
     * @param {NextFunction} next 
     */
    @loggedMethod('answers with the token of the user')
    public async authCallback(req: Request, res: Response, next: NextFunction) {
        try {
            const user = req.user as UserEntity
            res.json(await this.authService.callback(user))
        } catch (e) {
            next(e)
        }
    }

    /**
     * This function is to take care about the log out function
     * @param {Request} req 
     * @param {Response} res 
     * @param {NextFunction} next 
     */
    @loggedMethod('ends the session')
    public async logout(req: express.Request, res: express.Response, next: express.NextFunction) {
        req.logout(function (err) {
            if (err) { return next(err) }
            res.redirect('http://localhost:8080')
        })
    }

}
