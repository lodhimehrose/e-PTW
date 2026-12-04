/** @type {import('next').NextConfig} */
const pdfFiles = ["./node_modules/pdfkit/js/standard-fonts/**/*", "./node_modules/pdfkit/js/data/**/*"];

const nextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "25mb" },
    // pdfkit loads its built-in fonts (Helvetica etc.) at runtime, so the build
    // does not see them. Ship them with every function that renders a PDF.
    outputFileTracingIncludes: {
      "/api/pdf/**": pdfFiles,
      "/admin/**": pdfFiles,
      "/api/cron/**": pdfFiles,
    },
  },
};
export default nextConfig;
