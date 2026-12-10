import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  endpoint: string;
}

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    return null;
  }

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  };
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}

export interface R2PublicConfig {
  bucket: string;
  baseUrl: string;
}

export function getR2PublicConfig(): R2PublicConfig | null {
  const bucket = process.env.R2_PUBLIC_BUCKET;
  const baseUrl = process.env.R2_PUBLIC_BASE_URL?.replace(/\/+$/, "");

  if (!bucket || !baseUrl) return null;
  return { bucket, baseUrl };
}

export function isR2PublicConfigured(): boolean {
  return getR2PublicConfig() !== null;
}

let client: S3Client | null = null;

function getClient(config: R2Config): S3Client {
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: config.endpoint,
      forcePathStyle: true,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
    });
  }
  return client;
}

const BLOCKED_MIME = new Set([
  "text/html",
  "application/xhtml+xml",
  "image/svg+xml",
  "application/javascript",
  "text/javascript",
]);

const INLINE_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export function isBlockedMime(mime: string): boolean {
  return BLOCKED_MIME.has(mime.toLowerCase());
}

export function isInlineImage(mime: string): boolean {
  return INLINE_IMAGE_MIME.has(mime.toLowerCase());
}

export function isPublicImageMime(mime: string): boolean {
  return INLINE_IMAGE_MIME.has(mime.toLowerCase());
}

function extensionFor(fileName: string): string {
  return (
    fileName
      .split(".")
      .pop()
      ?.toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 8) || "bin"
  );
}

function objectKey(prefix: string, fileName: string): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${prefix}/${year}/${month}/${crypto.randomUUID()}.${extensionFor(fileName)}`;
}

export function buildAttachmentKey(fileName: string): string {
  return objectKey("archive", fileName);
}

export function buildPublicImageKey(fileName: string): string {
  return objectKey("posts", fileName);
}

export async function createUploadUrl(args: {
  bucket?: string;
  key: string;
  contentType: string;
}): Promise<string> {
  const config = getR2Config();
  if (!config) throw new Error("r2_not_configured");

  const command = new PutObjectCommand({
    Bucket: args.bucket ?? config.bucket,
    Key: args.key,
    ContentType: args.contentType,
  });

  return getSignedUrl(getClient(config), command, { expiresIn: 600 });
}

function safeDisposition(fileName: string): string {
  const base = fileName.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "download";
  const ascii = base.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return `filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(base)}`;
}

export async function createDownloadUrl(args: {
  key: string;
  fileName: string;
  mimeType: string;
  inline: boolean;
}): Promise<string> {
  const config = getR2Config();
  if (!config) throw new Error("r2_not_configured");

  const command = new GetObjectCommand({
    Bucket: config.bucket,
    Key: args.key,
    ResponseContentType: args.mimeType,
    ResponseContentDisposition: `${args.inline ? "inline" : "attachment"}; ${safeDisposition(args.fileName)}`,
    ResponseCacheControl: "private, no-store",
  });

  return getSignedUrl(getClient(config), command, { expiresIn: 300 });
}

export async function uploadBackupToR2(
  key: string,
  body: string,
): Promise<void> {
  const config = getR2Config();
  if (!config) throw new Error("r2_not_configured");

  await getClient(config).send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      ContentType: "application/json; charset=utf-8",
      Body: body,
    }),
  );
}

export async function deleteR2Object(key: string): Promise<void> {
  const config = getR2Config();
  if (!config) return;

  await getClient(config).send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }),
  );
}
