import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { MarketPanel } from "@/components/panels/MarketPanel";

export const Route = createFileRoute("/market")({
  component: () => <AppShell title="Market"><MarketPanel /></AppShell>,
  head: () => ({ meta: [{ title: "Market — GameDev Sim" }] }),
});
