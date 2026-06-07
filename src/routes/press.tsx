import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { PressPanel } from "@/components/panels/PressPanel";

export const Route = createFileRoute("/press")({
  component: () => <AppShell title="Trade Press"><PressPanel /></AppShell>,
  head: () => ({ meta: [{ title: "Trade Press — GameDev Sim" }] }),
});
