import express from "express";
import httpStatus from "http-status";
import { z } from "zod";

import { aiChatService } from "../services";
import { HydratedUser } from "../models";
import { catchAsync } from "../utils/catchAsync";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  app: z.string().trim().max(80).optional(),
  page: z.string().trim().max(500).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(8)
    .optional(),
});

const chat = catchAsync(async (req: express.Request, res: express.Response) => {
  const input = chatSchema.parse(req.body);
  const user = req.user as HydratedUser | undefined;
  const result = await aiChatService.chat({
    ...input,
    userId: user?.id,
  });
  res.status(httpStatus.OK).send(result);
});

export { chat };
