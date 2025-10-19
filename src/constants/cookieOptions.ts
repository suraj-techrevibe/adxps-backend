import { CookieOptions } from "express";

import { config } from "./config";

const isProd = config.env === "production";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  domain: config.cookieDomain,
  path: "/",
};

export { cookieOptions };
