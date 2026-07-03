import express from "express";

const KNOWN_APPS = ["event", "taxation", "travel", "consult", "auth", "account", "admin", "core"];

const appIdentification = (req: express.Request, _res: express.Response, next: express.NextFunction) => {
  const appName = req.headers["x-app-name"] as string | undefined;

  if (appName && KNOWN_APPS.includes(appName)) {
    (req as any).appName = appName;
  } else {
    (req as any).appName = "default";
  }

  next();
};

export { appIdentification };
