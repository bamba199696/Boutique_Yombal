import type { NextConfig } from "next";

/** En-têtes de sécurité envoyés sur toutes les pages (le passage en HTTPS se fait au proxy, voir README). */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
];

const nextConfig: NextConfig = {
  // Serveur autonome pour l'image Docker (voir Dockerfile) ; Vercel construit à sa façon.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  serverExternalPackages: ["pg"],
  poweredByHeader: false,
  // Taille maximale d'un envoi de formulaire : les photos sont réduites dans le navigateur avant l'envoi
  // (et refusées au-delà de 8 Mo par le serveur, qui les redessine).
  experimental: { serverActions: { bodySizeLimit: "8mb" } },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
