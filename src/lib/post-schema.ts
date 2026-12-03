import { z } from 'astro/zod';

export const postSchema = z.object({
  title: z.string(),
  description: z.string(),
  pubDate: z.coerce.date(),
  updatedDate: z.coerce.date().optional(),
  category: z.enum(['开发', 'Linux']),
  tags: z.array(z.string()).default([]),
  issue: z.string(),
  reading: z.number(),
  draft: z.boolean().default(false),
});
