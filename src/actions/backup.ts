"use server";

import { requireAdmin } from "@/lib/auth";
import { buildBackupPayload } from "@/lib/backup";
import { uploadBackupToR2 } from "@/lib/r2";

export type BackupResult =
  | { ok: true; key: string }
  | { ok: false; error: string };

export async function backupToR2Action(): Promise<BackupResult> {
  await requireAdmin();

  try {
    const payload = await buildBackupPayload();
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    const day = String(now.getUTCDate()).padStart(2, "0");
    const stamp = now.toISOString().replace(/[:.]/g, "-");
    const key = `backups/${year}/${month}/${day}/backup-${stamp}.json`;

    await uploadBackupToR2(key, JSON.stringify(payload));
    return { ok: true, key };
  } catch {
    return { ok: false, error: "backup_failed" };
  }
}
