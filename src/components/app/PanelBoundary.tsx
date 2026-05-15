import * as React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface State { error: Error | null }

export class PanelBoundary extends React.Component<{ name?: string; children: React.ReactNode }, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State { return { error }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error(`[PanelBoundary:${this.props.name ?? "?"}]`, error, info.componentStack);
  }
  render() {
    if (this.state.error) {
      return (
        <Card className="p-4 border-destructive/40">
          <div className="text-sm font-medium text-destructive">Panel crashed: {this.props.name ?? "panel"}</div>
          <div className="mt-1 text-xs text-muted-foreground break-words">{this.state.error.message}</div>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => this.setState({ error: null })}>Retry</Button>
        </Card>
      );
    }
    return this.props.children;
  }
}
