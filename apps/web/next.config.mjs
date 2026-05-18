const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || ".next",
  transpilePackages: ["@opensitechat/db", "@opensitechat/rag", "@opensitechat/shared", "@opensitechat/ingest"]
};

export default nextConfig;
