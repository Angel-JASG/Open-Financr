import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Open Financr",
    short_name: "Financr",
    description: "Gestión financiera personal y empresarial, self-hosted.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#141c1a",
    theme_color: "#141c1a",
    icons: [
      { src: "/logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  }
}
