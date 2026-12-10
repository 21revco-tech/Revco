import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { isPrismaConfigured } from "@/lib/db/prisma";
import { getSupabaseAdminClient, isSupabaseConfigured } from "@/lib/db/supabase";
import { readEnv } from "@/lib/env";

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

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  const cloudinaryUrl = readEnv("CLOUDINARY_URL");
  if (cloudinaryUrl) {
    try {
      const parsed = new URL(cloudinaryUrl);
      if (parsed.protocol === "cloudinary:" && parsed.hostname && parsed.username && parsed.password) {
        return {
          cloudName: decodeURIComponent(parsed.hostname).trim(),
          apiKey: decodeURIComponent(parsed.username).trim(),
          apiSecret: decodeURIComponent(parsed.password).trim(),
        };
      }
    } catch {
      // Fall back to discrete CLOUDINARY_* env vars below
    }
  }

  const cloudName = readEnv("CLOUDINARY_CLOUD_NAME");
  const apiKey = readEnv("CLOUDINARY_API_KEY");
  const apiSecret = readEnv("CLOUDINARY_API_SECRET");
  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }
  return null;
}

async function uploadToCloudinary(
  buffer: Buffer,
  mimeType: string,
  folder: string,
  publicId: string,
  config: CloudinaryConfig
): Promise<string> {
  const { cloudName, apiKey, apiSecret } = config;
  const timestamp = Math.floor(Date.now() / 1000);
  const folderPath = `revco/${folder}`;

  const paramsToSign = `folder=${folderPath}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

  const body = new FormData();
  const dataUri = `data:${mimeType};base64,${buffer.toString("base64")}`;
  body.append("file", dataUri);
  body.append("folder", folderPath);
  body.append("public_id", publicId);
  body.append("timestamp", String(timestamp));
  body.append("api_key", apiKey);
  body.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body,
  });
  const json = (await res.json()) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message || "Cloudinary upload failed");
  }
  return json.secure_url;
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

  const baseId = `${folder}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const safeFilename = `${baseId}${ext}`;

  const cloudinary = getCloudinaryConfig();
  if (cloudinary) {
    const secureUrl = await uploadToCloudinary(buffer, file.type, folder, baseId, cloudinary);
    return { url: secureUrl, filename: safeFilename };
  }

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

  if (isPrismaConfigured()) {
    throw new Error(
      "Cloudinary configuration is required (CLOUDINARY_URL or CLOUDINARY_*). Images are stored in Cloudinary and are never written to the Neon database."
    );
  }

  // Local development disk fallback (only when Neon/Prisma and Supabase are not active)
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, safeFilename), buffer);

  return {
    url: `/api/uploads/${safeFilename}`,
    filename: safeFilename,
  };
}
