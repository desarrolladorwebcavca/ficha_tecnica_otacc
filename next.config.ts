import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    domains: [
      "pagina-otacc.s3.amazonaws.com",
      "aws.bucket.co",
      "inmuebles-fotos.s3.amazonaws.com",
    ],
  },
};

export default nextConfig;
