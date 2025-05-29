import express from "express";

import homeRoute from "./home.route";
import documentRoute from "./document.route";
import taxationRoute from "./taxation.route";

const router = express.Router();

const routes = [
  {
    path: "/",
    route: homeRoute,
  },
  {
    path: "/documents",
    route: documentRoute,
  },
  {
    path: "/taxations",
    route: taxationRoute,
  },
];

routes.forEach((route) => {
  router.use(route.path, route.route);
});

export default router;
