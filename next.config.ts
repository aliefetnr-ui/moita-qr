import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Üst klasörlerdeki başka lock dosyaları proje kökü sanılmasın.
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
