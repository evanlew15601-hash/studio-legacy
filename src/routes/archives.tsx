import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { ArchivesPanel } from "@/components/panels/ArchivesPanel";

export const Route = createFileRoute("/archives")({
  component: () => <AppShell title="Industry Archives"><ArchivesPanel /></AppShell>,
  head: () => ({
    meta: [
      { title: "Industry Archives — GameDev Studio Simulator" },
      { name: "description", content: "Browse decades of fictional game industry history: awards, best sellers, studio dossiers, and closures." },
      { property: "og:title", content: "Industry Archives — GameDev Studio Simulator" },
      { property: "og:description", content: "Decades of remembered games, awards, rivalries and studio closures in your simulated industry." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
