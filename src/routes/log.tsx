import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { LogPanel } from "@/components/panels/LogPanel";

export const Route = createFileRoute("/log")({
  component: () => <AppShell title="History"><LogPanel /></AppShell>,
  head: () => ({ meta: [{ title: "History — GameDev Sim" }] }),
});
