import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { CheckCircle2, Circle, ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface Goal {
  id: string;
  label: string;
  done: boolean;
  href?: string;
  hint?: string;
}

// Adaptive next-step objectives, so a new player always knows what to do.
export function GoalsWidget() {
  const state = useGame((s) => s.state)!;
  const p = state.player;
  const myProjects = state.projects.filter((x) => x.ownerStudioId === p.id);
  const active = myProjects.filter((x) => x.stage !== "launched" && x.stage !== "postlaunch" && x.stage !== "cancelled");
  const shipped = myProjects.filter((x) => x.stage === "launched" || x.stage === "postlaunch");
  const hasEngine = state.engines.some((e) => e.ownerStudioId === p.id && !e.retired);
  const assigned = state.staff.some((s) => s.assignedProjectId);
  const hasMarketing = active.some((x) => x.marketingSpend > 0);
  const hasFranchise = state.franchises.some((f) => f.ownerStudioId === p.id);

  const goals: Goal[] = [
    {
      id: "engine",
      label: "License or build an engine",
      done: hasEngine,
      href: "/engines",
      hint: "Engines power every project. License one cheap to start.",
    },
    {
      id: "project",
      label: "Start your first project",
      done: myProjects.length > 0,
      href: "/projects",
      hint: "Pick a scope you can afford and a genre that fits.",
    },
    {
      id: "assign",
      label: "Assign staff to a project",
      done: assigned || shipped.length > 0,
      href: "/staff",
      hint: "Idle staff still cost salary. Put them on a project.",
    },
    {
      id: "marketing",
      label: "Plan a marketing campaign",
      done: hasMarketing || shipped.length > 0,
      href: "/market",
      hint: "Hype drives launch sales — don't ship cold.",
    },
    {
      id: "ship",
      label: "Ship your first game",
      done: shipped.length > 0,
      href: "/projects",
    },
    {
      id: "franchise",
      label: "Form a franchise (review ≥ 65)",
      done: hasFranchise,
      href: "/franchises",
      hint: "Sequels inherit fanbase. Long-term cash flow.",
    },
  ];

  const next = goals.find((g) => !g.done);
  const doneCount = goals.filter((g) => g.done).length;

  return (
    <Card className="p-4 min-w-0">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Studio goals</div>
        <div className="text-[10px] text-muted-foreground font-mono">{doneCount}/{goals.length}</div>
      </div>
      <ul className="text-sm space-y-1.5">
        {goals.map((g) => {
          const isNext = g === next;
          const row = (
            <span className="flex items-center gap-2 min-w-0">
              {g.done ? (
                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
              ) : (
                <Circle className={`h-4 w-4 shrink-0 ${isNext ? "text-foreground" : "text-muted-foreground"}`} />
              )}
              <span className={`truncate ${g.done ? "text-muted-foreground line-through" : isNext ? "font-medium" : ""}`}>
                {g.label}
              </span>
              {isNext && g.href && <ArrowRight className="h-3.5 w-3.5 ml-auto text-muted-foreground shrink-0" />}
            </span>
          );
          return (
            <li key={g.id}>
              {g.href && !g.done ? (
                <Link to={g.href} className="block rounded px-1.5 py-0.5 -mx-1.5 hover:bg-accent/50">
                  {row}
                </Link>
              ) : (
                <div className="px-1.5 py-0.5">{row}</div>
              )}
              {isNext && g.hint && (
                <div className="text-[11px] text-muted-foreground pl-7 mt-0.5">{g.hint}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
