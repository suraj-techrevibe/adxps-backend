// import express from "express";
// import { inHTMLData } from "xss-filters";

// function sanitizeValue(value: any): any {
//   if (typeof value === "string") {
//     return inHTMLData(value).trim();
//   }

//   if (typeof value === "object" && value !== null) {
//     for (const key in value) {
//       value[key] = sanitizeValue(value[key]);
//     }
//   }

//   return value;
// }

// function xssSanitize() {
//   return (
//     req: express.Request,
//     _res: express.Response,
//     next: express.NextFunction
//   ) => {
//     if (req.body) sanitizeValue(req.body);
//     if (req.query) sanitizeValue(req.query);
//     if (req.params) sanitizeValue(req.params);

//     next();
//   };
// }

// export { xssSanitize };
