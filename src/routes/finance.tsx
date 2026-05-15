import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { FinancePanel } from "@/components/panels/FinancePanel";

export const Route = createFileRoute("/finance")({
  component: () => <AppShell title="Finance"><FinancePanel /></AppShell>,
  head: () => ({ meta: [{ title: "Finance — GameDev Sim" }] }),
});
