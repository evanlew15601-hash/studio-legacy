import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { FranchisesPanel } from "@/components/panels/FranchisesPanel";

export const Route = createFileRoute("/franchises")({
  component: () => <AppShell title="Franchises & DLC"><FranchisesPanel /></AppShell>,
});
