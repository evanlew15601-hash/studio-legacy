import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { PlatformsPanel } from "@/components/panels/PlatformsPanel";

export const Route = createFileRoute("/platforms")({
  component: () => <AppShell title="Platforms & Console Relations"><PlatformsPanel /></AppShell>,
  head: () => ({
    meta: [
      { title: "Platforms & Console Relations | Game Studio Sim" },
      { name: "description", content: "Manage dev kits, platform relationships, and exclusivity deals." },
      { property: "og:title", content: "Platforms & Console Relations | Game Studio Sim" },
      { property: "og:description", content: "Manage dev kits, platform relationships, and exclusivity deals." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
