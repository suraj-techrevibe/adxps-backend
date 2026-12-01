import express from "express";

import { aiChatController } from "../../controllers";
import { optionalAuthenticate } from "../../middlewares";

const router = express.Router();

router.route("/chat").post(optionalAuthenticate(), aiChatController.chat);

export default router;
