import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sudoku",
    short_name: "Sudoku",
    description: "Nyugodt, reklámmentes sudoku",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f6f0e4",
    theme_color: "#24457a",
    lang: "hu",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // full-bleed background, so the same art works as a maskable (adaptive) icon
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
