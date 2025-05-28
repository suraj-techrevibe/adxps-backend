import { z } from "zod";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "../../.env") });

export const envVarsSchema = z.object({
  MONGODB_URL: z.string(),
  NODE_ENV: z.enum(["production", "development", "test"]),
  PORT: z.coerce.number(),
  ALLOWED_ORIGIN: z.string(),
  CLOUDINARY_CLOUD_NAME: z.string(),
  CLOUDINARY_API_KEY: z.string(),
  CLOUDINARY_API_SECRET: z.string(),
});

const { data: envVars, error, success } = envVarsSchema.safeParse(process.env);

if (!success) {
  throw new Error(`Config validation error: ${String(error)}`);
}

export const config = {
  env: envVars.NODE_ENV,
  mongoose: {
    options: {},
    url: envVars.MONGODB_URL,
  },
  port: envVars.PORT,
  allowedOrigin: envVars.ALLOWED_ORIGIN,
  cloudinary: {
    cloudName: envVars.CLOUDINARY_CLOUD_NAME,
    apiKey: envVars.CLOUDINARY_API_KEY,
    apiSecret: envVars.CLOUDINARY_API_SECRET,
  },
};
