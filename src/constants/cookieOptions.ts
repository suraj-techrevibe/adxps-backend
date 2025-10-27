import { CookieOptions } from "express";

import { config } from "./config";

const isProd = config.env === "production";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  domain: config.cookieDomain,
  path: "/",
  maxAge: config.jwt.refreshExpirationDays * 24 * 60 * 60 * 1000,
};

export { cookieOptions };
