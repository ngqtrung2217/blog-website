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
  category_id: z.string().uuid().nullable().optional(),
  // Archive-first: new posts are private unless explicitly made public.
  visibility: z.enum(["public", "private"]).default("private"),
  status: z.enum(["draft", "published"]),
});

export type PostInput = z.infer<typeof postInputSchema>;

export const categoryInputSchema = z.object({
  id: z.string().uuid().optional(),
  parentId: z.string().uuid().nullable().optional(),
  nameVi: z.string().trim().min(1).max(80),
  nameEn: z.string().trim().min(1).max(80),
  slug: z.string().trim().max(120).default(""),
  descriptionVi: z.string().trim().max(500).default(""),
  descriptionEn: z.string().trim().max(500).default(""),
  visibility: z.enum(["public", "private"]).default("public"),
  position: z.number().int().min(0).max(999).default(0),
});

export type CategoryInput = z.infer<typeof categoryInputSchema>;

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

export const presignUploadSchema = z.object({
  scope: z.enum(["public", "archive"]).default("archive"),
  fileName: z.string().trim().min(1).max(200),
  contentType: z.string().trim().min(3).max(150),
  size: z.number().int().positive().max(209_715_200),
});

export const registerAttachmentSchema = z.object({
  postId: z.string().uuid(),
  storageKey: z
    .string()
    .regex(
      /^archive\/[0-9]{4}\/[0-9]{2}\/[0-9a-f-]{36}\.[a-z0-9]{1,8}$/,
      "invalid_key",
    ),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(3).max(150),
  size: z.number().int().nonnegative().max(209_715_200),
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
