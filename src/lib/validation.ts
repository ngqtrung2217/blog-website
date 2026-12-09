import { z } from "zod";

export const postInputSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().max(120).default(""),
  title_vi: z.string().trim().max(200).default(""),
  title_en: z.string().trim().max(200).default(""),
  excerpt_vi: z.string().trim().max(500).default(""),
  excerpt_en: z.string().trim().max(500).default(""),
  content_vi: z.string().max(200_000).default(""),
  content_en: z.string().max(200_000).default(""),
  cover_image_url: z.string().trim().max(2000).default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  status: z.enum(["draft", "published"]),
});

export type PostInput = z.infer<typeof postInputSchema>;

export const commentInputSchema = z.object({
  postId: z.string().uuid(),
  parentId: z.string().uuid().nullish(),
  authorName: z.string().trim().max(80).default(""),
  authorEmail: z.string().trim().max(320).default(""),
  body: z.string().trim().min(1, "comment_too_short").max(5000),
  // Honeypot — must stay empty. Bots fill it in.
  website: z.string().max(200).default(""),
});

export const replyInputSchema = z.object({
  postId: z.string().uuid(),
  parentId: z.string().uuid(),
  body: z.string().trim().min(1).max(5000),
});

export const moderateCommentSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["pending", "approved", "spam"]),
});

export const viewInputSchema = z.object({
  postId: z.string().uuid(),
  locale: z.enum(["vi", "en"]),
});

export const slugSchema = z
  .string()
  .trim()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "invalid_slug");
