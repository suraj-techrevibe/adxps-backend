import express from "express";

import { aiChatController } from "../../controllers";

const router = express.Router();

router.route("/chat").post(aiChatController.chat);

export default router;
