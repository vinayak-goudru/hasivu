import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function GET() {
  const apkPath = path.join(process.cwd(), "public", "downloads", "hasuvu.apk");
  const exists = fs.existsSync(apkPath);
  const sizeBytes = exists ? fs.statSync(apkPath).size : 0;

  return NextResponse.json({
    available: exists && sizeBytes > 0,
    downloadUrl: "/downloads/hasuvu.apk",
    sizeMb: exists ? Math.round((sizeBytes / (1024 * 1024)) * 100) / 100 : 0,
  });
}
