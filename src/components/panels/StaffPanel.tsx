import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { Discipline, StaffRole } from "@/game/types";
import { DISCIPLINES } from "@/game/types";
import { trainStaffCost } from "@/game/commands";

export function StaffPanel() {
  const state = useGame((s) => s.state)!;
  const assignStaff = useGame((s) => s.assignStaff);
  const fireStaff = useGame((s) => s.fireStaff);
  const hireStaff = useGame((s) => s.hireStaff);
  const trainStaff = useGame((s) => s.trainStaff);
  const sabbaticalStaff = useGame((s) => s.sabbaticalStaff);
  const setStaffGoal = useGame((s) => s.setStaffGoal);
  const myProjects = state.projects.filter((p) => p.ownerStudioId === state.player.id && p.stage !== "launched" && p.stage !== "postlaunch" && p.stage !== "cancelled");

  return (
    <div className="space-y-3 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{state.staff.length} staff · {state.staff.filter((s) => s.assignedProjectId).length} assigned · energy {state.player.energy}/{state.player.energyMax}</p>
        <div className="flex flex-wrap gap-1.5">
          {(["junior","mid","senior","lead"] as StaffRole[]).map((role) => (
            <Button key={role} size="sm" variant="outline"
              onClick={() => hireStaff(role)} disabled={state.player.energy < 1}>
              + Hire {role}
            </Button>
          ))}
        </div>
      </div>
      <Card className="min-w-0 overflow-x-auto p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Goal</TableHead>
              <TableHead className="text-xs">D/P/A/W/Au/Pr/QA</TableHead>
              <TableHead>Mood</TableHead>
              <TableHead>Burn</TableHead>
              <TableHead>$/wk</TableHead>
              <TableHead>Assignment</TableHead>
              <TableHead>Develop</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {state.staff.map((s) => {
              const trainCost = trainStaffCost(s);
              const rrCost = Math.round(s.salary * 2);
              return (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell><Badge variant="outline">{s.role}</Badge></TableCell>
                  <TableCell>
                    <Select value={s.goal} onValueChange={(v) => setStaffGoal(s.id, v as Discipline)}>
                      <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DISCIPLINES.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-xs font-mono">
                    {s.skills.design}/{s.skills.prog}/{s.skills.art}/{s.skills.writing}/{s.skills.audio}/{s.skills.prod}/{s.skills.qa}
                  </TableCell>
                  <TableCell>{Math.round(s.mood)}</TableCell>
                  <TableCell><span className={s.burnout > 70 ? "text-destructive" : ""}>{Math.round(s.burnout)}</span></TableCell>
                  <TableCell className="font-mono text-xs">${s.salary.toLocaleString()}</TableCell>
                  <TableCell>
                    <Select value={s.assignedProjectId ?? "none"}
                      onValueChange={(v) => assignStaff(s.id, v === "none" ? null : v)}>
                      <SelectTrigger className="w-40 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— Idle —</SelectItem>
                        {myProjects.map((p) => <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" className="h-7 px-2 text-[10px]"
                        title={`Train ${s.goal}: $${trainCost.toLocaleString()} + 1 energy. +Skill, +Burnout.`}
                        disabled={state.player.energy < 1 || state.player.cash < trainCost}
                        onClick={() => trainStaff(s.id)}>
                        Train ${Math.round(trainCost / 1000)}k
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-[10px]"
                        title={`Paid R&R: $${rrCost.toLocaleString()} + 1 energy. -35 burnout, +mood. Unassigns.`}
                        disabled={state.player.energy < 1 || state.player.cash < rrCost}
                        onClick={() => sabbaticalStaff(s.id)}>
                        R&R
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button size="sm" variant="ghost"
                      onClick={() => { if (confirm("Fire " + s.name + "?")) fireStaff(s.id); }}>
                      Fire
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
