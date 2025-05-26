import express from "express";

import { homeController } from "../../controllers";

const router = express.Router();

router.route("/").get(homeController.getHome);

export default router;
