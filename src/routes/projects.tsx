import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";
import { ProjectsPanel } from "@/components/panels/ProjectsPanel";

export const Route = createFileRoute("/projects")({
  component: () => <AppShell title="Projects"><ProjectsPanel /></AppShell>,
  head: () => ({ meta: [{ title: "Projects — GameDev Sim" }] }),
});
