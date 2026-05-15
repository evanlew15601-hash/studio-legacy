import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { StaffPanel } from "@/components/panels/StaffPanel";

export const Route = createFileRoute("/staff")({
  component: () => <AppShell title="Staff"><StaffPanel /></AppShell>,
  head: () => ({ meta: [{ title: "Staff — GameDev Sim" }] }),
});
