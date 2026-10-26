import express from "express";

import { auditActivityService } from "../services";

export function auditMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    res.once("finish", () => {
      const actor = req.user as { _id?: string; id?: string; role?: string } | undefined;
      const actorId = actor?._id ?? actor?.id;
      if (!actorId || req.path.includes("/audit-activities")) return;

      void auditActivityService.recordActivity({
        actor: String(actorId),
        actorRole: actor?.role ?? "UNKNOWN",
        method: req.method,
        path: req.originalUrl.split("?")[0],
        statusCode: res.statusCode,
        params: req.params as Record<string, string>,
        body: req.body,
      }).catch(() => undefined);
    });
  }
  next();
}
