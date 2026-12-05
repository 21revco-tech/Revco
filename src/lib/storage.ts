import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/db/supabase";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export async function saveUploadedImage(
  file: File,
  folder: "motorcycles" | "submissions"
): Promise<{ url: string; filename: string }> {
  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    throw new Error("Unsupported image format. Only JPG, PNG, and WEBP are allowed.");
  }
  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    throw new Error("Image must be between 1 KB and 8 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!hasValidImageMagicBytes(buffer, file.type)) {
    throw new Error("Invalid image file signature detected.");
  }

  const safeFilename = `${folder}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdminClient();
    const storagePath = `${folder}/${safeFilename}`;
    const { error } = await supabase.storage
      .from("revco-media")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });
    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }
    const { data } = supabase.storage.from("revco-media").getPublicUrl(storagePath);
    return { url: data.publicUrl, filename: safeFilename };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, safeFilename), buffer);

  return {
    url: `/api/uploads/${safeFilename}`,
    filename: safeFilename,
  };
}
