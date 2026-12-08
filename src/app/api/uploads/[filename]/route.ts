import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getRepo } from "@/lib/db";

const MIME_BY_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported media type" }, { status: 400 });
  }

  try {
    const repo = getRepo();
    const asset = await repo.getMediaAsset(filename);
    if (asset) {
      return new NextResponse(new Uint8Array(asset.data), {
        status: 200,
        headers: {
          "Content-Type": asset.contentType || contentType,
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  } catch {
    // Fall back to disk check below
  }

  const filePath = path.join(process.cwd(), "public", "uploads", filename);
  try {
    const buffer = await fs.readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
