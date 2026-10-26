import { z } from "zod";
import mongoose from "mongoose";

const createReferral = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Invalid email format"),
    phone: z.string().trim().min(7, "Phone number is invalid"),
    source: z.enum(["FORM", "INVITE"]),
  }),
});

const getMyReferrals = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
});

export { createReferral, getMyReferrals };
