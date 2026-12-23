import { z } from "zod";

export const searchQuerySchema = z
  .string()
  .trim()
  .min(2, "Type at least 2 characters")
  .max(100, "Search is too long");

export const idSchema = z.uuid();
