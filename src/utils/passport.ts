import express from "express";
import { Strategy as JwtStrategy, type VerifiedCallback } from "passport-jwt";

import { TokenEnum } from "../lib/enums";
import { userService, roleService, agentSessionService } from "../services";
import { config } from "../constants/config";
import { normalizeEventPermissions } from "../constants/eventRbac";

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

    // Fetch authorized modules for the user's role
    const dbRole = await roleService.getRoleByName(user.role);
    const userWithModules = user.toJSON();
    (userWithModules as any).authorizedModules = dbRole ? dbRole.modules : [];
    (userWithModules as any).authorizedPermissions = dbRole
      ? normalizeEventPermissions(dbRole.permissions)
      : [];
    (userWithModules as any).sid = payload.sid;

    if (payload.sid) {
      void agentSessionService.touch(payload.sid);
    }

    done(null, userWithModules);
  } catch (error) {
    done(error, false);
  }
}

export const jwtStrategy = new JwtStrategy(jwtOptions, jwtVerify);
