import helmet from "helmet";
import express from "express";
import httpStatus from "http-status";
import compression from "compression";
import cors, { type CorsOptions } from "cors";
// import mongoSanitize from "express-mongo-sanitize";

import {
  morgan,
  // xssSanitize,
  errorHandler,
  errorConverter,
} from "./middlewares";
import routes from "./routes/v1";
import { config } from "./constants/config";
import { ApiError } from "./utils/apiError";

const app = express();

if (config.env !== "test") {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// app.use(xssSanitize());
// app.use(mongoSanitize());

app.use(compression());

const corsOptions: CorsOptions = {
  origin: config.allowedOrigin,
  methods: "GET,POST,PATCH,DELETE",
  credentials: true,
};
app.use(cors(corsOptions));

app.use("/v1", routes);

app.use((_req, _res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, "Not Found!"));
});

app.use(errorConverter);
app.use(errorHandler);

export default app;
