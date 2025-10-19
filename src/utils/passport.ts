import express from "express";
import { Strategy as JwtStrategy, type VerifiedCallback } from "passport-jwt";

import { TokenEnum } from "../lib/enums";
import { userService } from "../services";
import { config } from "../constants/config";

function extractCookie(req: express.Request) {
  if (req && req.cookies && req.cookies.access_token) {
    return req.cookies.access_token;
  }
  return null;
}

const jwtOptions = {
  jwtFromRequest: extractCookie,
  secretOrKey: config.jwt.secrets.auth,
};

async function jwtVerify(payload: any, done: VerifiedCallback) {
  try {
    if (payload.type !== TokenEnum.ACCESS) {
      throw new Error("Invalid token type");
    }

    const user = await userService.getUserById(payload.sub);
    if (!user) {
      return done(null, false);
    }

    done(null, user);
  } catch (error) {
    done(error, false);
  }
}

export const jwtStrategy = new JwtStrategy(jwtOptions, jwtVerify);
