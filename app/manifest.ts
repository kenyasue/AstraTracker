import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "AstraTracker",
    short_name: "AstraTracker",
    description: "Listen to tracker music and edit modules.",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0b0e16",
    theme_color: "#10141e",
    categories: ["music", "entertainment"],
    icons: [
      { src: "/astra-192.png", sizes: "192x192", type: "image/png" },
      { src: "/astra-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/astra-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
