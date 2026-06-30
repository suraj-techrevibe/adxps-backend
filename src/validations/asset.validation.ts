import { z } from "zod";

const deleteAsset = z.object({
  body: z.object({
    url: z.string(),
  }),
});

export { deleteAsset };
