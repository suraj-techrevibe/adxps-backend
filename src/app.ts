import express from "express";

import { config } from "./constants/config";
import * as morgan from "./utils/morgan";

const app = express();

if (config.env !== "test") {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

export default app;
