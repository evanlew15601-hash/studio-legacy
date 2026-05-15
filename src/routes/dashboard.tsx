import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { DashboardPanel } from "@/components/panels/DashboardPanel";

export const Route = createFileRoute("/dashboard")({
  component: () => <AppShell title="Dashboard"><DashboardPanel /></AppShell>,
  head: () => ({ meta: [{ title: "Dashboard — GameDev Sim" }] }),
});
