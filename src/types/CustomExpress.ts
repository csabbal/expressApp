import {Request, NextFunction} from 'express'
import { AuthenticatedUser } from './Permission'

export interface AppRequest extends Request{
    user: AuthenticatedUser
}

export interface AppResponse extends Response {}

export interface AppNextFunction extends NextFunction{
    user: AuthenticatedUser
}
