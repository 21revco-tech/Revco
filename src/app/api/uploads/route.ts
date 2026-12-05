import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const folderRaw = String(formData.get("folder") || "submissions");
    const folder = folderRaw === "motorcycles" ? "motorcycles" : "submissions";

    // Only authenticated administrators can upload directly into the public motorcycles folder
    if (folder === "motorcycles") {
      const admin = await getCurrentAdmin();
      if (!admin) {
        return NextResponse.json(
          { error: "Administrator authentication required for inventory uploads." },
          { status: 401 }
        );
      }
    }

    const files = formData.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ error: "No image files provided." }, { status: 400 });
    }
    if (files.length > 10) {
      return NextResponse.json({ error: "Maximum 10 images per upload." }, { status: 400 });
    }

    const uploaded: Array<{ url: string; filename: string }> = [];
    for (const file of files) {
      const result = await saveUploadedImage(file, folder);
      uploaded.push(result);
    }

    return NextResponse.json({ files: uploaded }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Image upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
