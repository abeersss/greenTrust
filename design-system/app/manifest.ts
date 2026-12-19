import type { MetadataRoute } from "next";

/**
 * Minimal web app manifest. The icon is a 512x512 PNG of the existing
 * shield favicon (app/icon.svg), the same file the Organization JSON-LD
 * uses as its logo. Replace both with a designed icon set when one exists.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CyberAbeer",
    short_name: "CyberAbeer",
    description: "GreenTrust AI and CyberAbeer Labs.",
    start_url: "/en",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f4c5c",
    icons: [{ src: "/brand/cyberabeer-logo-512.png", sizes: "512x512", type: "image/png" }],
  };
}
