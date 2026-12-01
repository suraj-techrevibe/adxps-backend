import helmet from "helmet";
import express from "express";
import passport from "passport";
import httpStatus from "http-status";
import compression from "compression";
import cookieParser from "cookie-parser";
import cors, { type CorsOptions } from "cors";
import { rateLimit } from "express-rate-limit";

import {
  morgan,
  errorHandler,
  errorConverter,
  xssSanitize,
  mongoSanitize,
  appIdentification,
  auditMiddleware,
} from "./middlewares";
import routes from "./routes/v1";
import { config } from "./constants/config";
import { ApiError } from "./utils/apiError";
import { jwtStrategy } from "./utils/passport";
import stripeRoute from "./routes/v1/stripe.route";

const app = express();

app.set("trust proxy", 1);

if (config.env !== "test") {
  app.use(morgan.successHandler);
  app.use(morgan.errorHandler);
}

app.use(helmet());

app.use(appIdentification);

app.use("/v1/stripe", stripeRoute);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());

app.use(xssSanitize());
app.use(mongoSanitize());

app.use(compression());

const corsOptions: CorsOptions = {
  origin: Object.values(config.clientDomains),
  methods: "GET,POST,PATCH,DELETE,PUT,OPTIONS",
  credentials: true,
};
app.use(cors(corsOptions));

app.use(passport.initialize());
passport.use("jwt", jwtStrategy);
app.use(auditMiddleware);

const defaultLimiter = rateLimit({
  windowMs: config.rateLimit.intervalMinutes * 60 * 1000,
  limit: config.rateLimit.maxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many requests, please try again later",
  },
});

const limitedPaths = [
  "/v1/health",
  "/v1/assets",
  "/v1/inquiry",
  "/v1/taxation/tax-filing",
  "/v1/taxation/expert-booking",
  "/v1/travel/flight-booking",
  "/v1/travel/package-booking",
  "/v1/travel/contact",
  "/v1/consult/appointment-booking",
  "/v1/consult/instructor-booking",
  "/v1/auth",
  "/v1/events/public/",
  "/v1/events/public/:eventSlug",
  "/v1/events/public/:eventSlug/checkout",
  "/v1/events/public/:eventSlug/custom-checkout",
  "/v1/kirtan-saanjh/volunteers",
  "/v1/kirtan-saanjh/partners",
  "/v1/kirtan-saanjh/donations/checkout",
  "/v1/kirtan-saanjh/sections",
  "/v1/kirtan-saanjh/community-updates",
  "/v1/site-content/public/:scope/:type",
  "/v1/ai/chat",
];

limitedPaths.forEach((path) => {
  app.use(path, defaultLimiter);
});

app.use("/v1", routes);

app.use((_req, _res, next) => {
  next(new ApiError(httpStatus.NOT_FOUND, "Not Found!"));
});

app.use(errorConverter);
app.use(errorHandler);

export default app;
