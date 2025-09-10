import express from "express";
import sanitizeHtml from "sanitize-html";

const allowedTags: string[] = [
  "p",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "span",
  "strong",
  "em",
  "u",
  "s",
  "mark",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "pre",
  "code",
  "blockquote",
  "hr",
];

const allowedAttributes: Record<string, sanitizeHtml.AllowedAttribute[]> = {
  "*": ["class", "style"],
  code: ["spellcheck"],
  mark: ["data-color"],
  a: ["target", "rel", "href"],
  img: ["src", "alt", "title", "width", "height", "id"],
};

function sanitize(data: any): any {
  if (typeof data === "string") {
    return sanitizeHtml(data, {
      disallowedTagsMode: "escape",
      allowedTags,
      allowedAttributes,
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
