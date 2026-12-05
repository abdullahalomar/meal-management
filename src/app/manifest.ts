import type { MetadataRoute } from "next";

// Lets members "Add to Home Screen" on their phones
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Meal Management",
    short_name: "Meals",
    description: "Track meals, bazar, deposits and shared bills for your mess",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8f7",
    theme_color: "#059669",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
