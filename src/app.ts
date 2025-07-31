import helmet from "helmet";
import express from "express";
import passport from "passport";
import httpStatus from "http-status";
import compression from "compression";
import cors, { type CorsOptions } from "cors";
import { rateLimit } from "express-rate-limit";

import routes from "./routes/v1";
import { config } from "./constants/config";
import { ApiError } from "./utils/apiError";
import { jwtStrategy } from "./utils/passport";
import { morgan, errorHandler, errorConverter } from "./middlewares";

const app = express();

if (config.env !== "test") {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(helmet());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(compression());

const corsOptions: CorsOptions = {
  origin: config.allowedOrigin,
  methods: "GET,POST,PATCH,DELETE,OPTIONS",
  credentials: true,
};
app.use(cors(corsOptions));

app.use(passport.initialize());
passport.use("jwt", jwtStrategy);

if (config.env === "production") {
  const defaultLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 1000,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/v1/assets", defaultLimiter);
  app.use("/v1/inquiry", defaultLimiter);
  app.use("/v1/taxation", defaultLimiter);
  app.use("/v1/travel", defaultLimiter);
  app.use("/v1/consult", defaultLimiter);
  app.use("/v1/auth", defaultLimiter);
}

app.use("/v1", routes);

app.use((_req, _res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, "Not Found!"));
});

app.use(errorConverter);
app.use(errorHandler);

export default app;
