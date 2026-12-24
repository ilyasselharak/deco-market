import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Deco Casa, électroménager au Maroc",
    short_name: "Deco Casa",
    start_url: "/",
    display: "standalone",
    background_color: "#fbfcfa",
    theme_color: "#0f5b4e",
    lang: "fr-MA",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
