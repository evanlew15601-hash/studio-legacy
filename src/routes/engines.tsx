import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { EnginesPanel } from "@/components/panels/EnginesPanel";

export const Route = createFileRoute("/engines")({
  component: () => <AppShell title="Engines"><EnginesPanel /></AppShell>,
});
