import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Render continues using the normal Next.js server build. The iOS shell
  // opts into a static export so the website ships locally inside Capacitor.
  ...(process.env.CAPACITOR_BUILD === "1" ? { output: "export" as const } : {}),
};

export default nextConfig;
