import { useGame } from "@/game/store";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export function LogPanel() {
  const log = useGame((s) => s.state?.log ?? []);
  return (
    <Card className="p-0 min-w-0 overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Week</TableHead>
            <TableHead className="w-28">Kind</TableHead>
            <TableHead>Event</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {log.map((e, i) => (
            <TableRow key={i}>
              <TableCell className="text-muted-foreground font-mono text-xs">w{e.week}</TableCell>
              <TableCell><Badge variant="outline" className="text-[10px]">{e.kind}</Badge></TableCell>
              <TableCell className="break-words">{e.text}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
