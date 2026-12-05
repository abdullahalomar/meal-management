import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// PNG version of icon.svg for iPhone home screens and the web app manifest
export default function AppleIcon() {
  const svg = fs.readFileSync(path.join(process.cwd(), "src/app/icon.svg"));
  return new ImageResponse(<img src={`data:image/svg+xml;base64,${svg.toString("base64")}`} width={180} height={180} alt="" />, size);
}
