import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useGame } from "@/game/store";
import { Landing } from "@/components/app/AppShell";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({ meta: [
    { title: "GameDev Studio Simulator" },
    { name: "description", content: "Run a game studio across decades — staff, projects, market, and the long tail." },
  ]}),
});

function Index() {
  const state = useGame((s) => s.state);
  const hydrate = useGame((s) => s.hydrate);
  const navigate = useNavigate();
  useEffect(() => { hydrate(); }, [hydrate]);
  useEffect(() => { if (state) navigate({ to: "/dashboard" }); }, [state, navigate]);
  if (state) return null;
  return <Landing />;
}
