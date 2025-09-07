import express from "express";
import sanitizeHtml from "sanitize-html";

function sanitize(data: any): any {
  if (typeof data === "string") {
    return sanitizeHtml(data, {
      disallowedTagsMode: "escape",
      textFilter: function (text) {
        return text.replace(/&amp;/g, "&");
      },
    });
  } else if (Array.isArray(data)) {
    return data.map(sanitize);
  } else if (data && typeof data === "object") {
    const sanitized: any = {};

    for (const key in data) {
      sanitized[key] = sanitize(data[key]);
    }

    return sanitized;
  }

  return data;
}

function xssSanitize() {
  return (
    req: express.Request,
    _res: express.Response,
    next: express.NextFunction
  ) => {
    if (req.body) req.body = sanitize(req.body);
    if (req.params) req.params = sanitize(req.params);

    if (req.query) {
      const sanitizedQuery = sanitize(req.query);
      Object.defineProperty(req, "query", {
        value: sanitizedQuery,
        writable: false,
        configurable: true,
        enumerable: true,
      });
    }

    next();
  };
}

export { xssSanitize };
