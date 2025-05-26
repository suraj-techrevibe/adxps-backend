import helmet from "helmet";
import express from "express";
import compression from "compression";
import cors, { type CorsOptions } from "cors";
import mongoSanitize from "express-mongo-sanitize";

import * as morgan from "./utils/morgan";
import { config } from "./constants/config";
import { xss } from "./utils/xss";

const app = express();

if (config.env !== "test") {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(xss());
app.use(mongoSanitize());

app.use(compression());

const corsOptions: CorsOptions = {
  origin: config.allowedOrigin,
  methods: "GET,POST,PATCH,DELETE",
  credentials: true,
};
app.use(cors(corsOptions));

export default app;
