import type { NextConfig } from "next";

const preview = process.env.YUKTIONE_PREVIEW_BUILD;
const config: NextConfig = {
  distDir: preview === "1" ? ".next/preview" : preview && /^\d+$/.test(preview) ? `.next/preview-${preview}` : ".next",
  devIndicators: false,
};

export default config;
