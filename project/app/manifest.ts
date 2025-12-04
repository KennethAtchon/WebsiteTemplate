import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CalcPro - Professional Services",
    short_name: "CalcPro",
    description:
      "Professional services and products delivered by certified practitioners.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0d9488",
    orientation: "portrait-primary",
    scope: "/",
    lang: "en-US",
    categories: ["health", "wellness", "lifestyle"],
    icons: [
      {
        src: "/icon.png",
        sizes: "102x109",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/logo.png",
        sizes: "326x111",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Book Appointment",
        short_name: "Book",
        description: "Schedule your appointment",
        url: "/booking",
      },
      {
        name: "Browse Products",
        short_name: "Products",
        description: "Explore our product options",
        url: "/",
      },
      {
        name: "Contact Us",
        short_name: "Contact",
        description: "Get in touch with our support team",
        url: "/contact",
      },
    ],
    related_applications: [
      {
        platform: "webapp",
        url: "https://calcpro.com/manifest.json",
      },
    ],
    prefer_related_applications: false,
  };
}
