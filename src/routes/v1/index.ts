import express from "express";

import homeRoute from "./home.route";
import assetRoute from "./asset.route";
import taxationRoute from "./taxation.route";
import travelRoute from "./travel.route";

const router = express.Router();

const routes = [
  {
    path: "/",
    route: homeRoute,
  },
  {
    path: "/assets",
    route: assetRoute,
  },
  {
    path: "/taxation",
    route: taxationRoute,
  },
  {
    path: "/travel",
    route: travelRoute,
  },
];

routes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
