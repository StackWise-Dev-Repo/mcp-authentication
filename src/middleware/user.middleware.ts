import type { NextFunction, Request, Response } from "express";
import { auth } from "../lib/auth.js";


export async function protectResource(req: Request, res: Response, next: NextFunction) {
    
    const requestHeaders = req.headers;

    if (!requestHeaders.cookie) {
      return res.status(400).json({
        errorCode: "NO_COOKIE_FOUND",
        error: "There is no cookie in this request.",
      });
    }
    
    try {
        const headers = new Headers();
        
        if(requestHeaders.cookie) {
            headers.set("Cookie", requestHeaders.cookie)
        }

        const session = await auth.api.getSession({
            headers: headers,
        });
        
        if(!session) {
            return res.status(400).json({
              errorCode: "SESSION_EXPIRED",
              error: "Your session is expired. Please login again to get new token.",
            });
        }

        req.user = {
            id: session.user.id,
            email: session.user.email,
            role: session.user.role
        };

        next();

    } catch(error: any) {
        return res.status(400).json({
          errorCode: "SESSION_ERROR_TERMINAL",
          error: "Your session is expired. Please login again to get new token." + error.message,
        });
    }
}


