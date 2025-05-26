import express from "express";
import cors, { type CorsOptions } from "cors";

import { config } from "./constants/config";
import * as morgan from "./utils/morgan";

const app = express();

if (config.env !== "test") {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const corsOptions: CorsOptions = {
  origin: config.allowedOrigin,
  methods: "GET,POST,PATCH,DELETE",
  credentials: true,
};
app.use(cors(corsOptions));

export default app;
