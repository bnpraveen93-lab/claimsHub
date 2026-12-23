import { ArrowRightLeft, CheckCircle2, CircleAlert, Minus, TriangleAlert } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AnalysisResult, Tone } from "@/lib/claim-types";
import { cn } from "@/lib/utils";

import { Panel, PanelHeader, ToneBadge } from "./primitives";
import { useClaimWorkspace } from "./workspace-context";

const TONE_ICON: Record<Tone, typeof CheckCircle2> = {
  success: CheckCircle2,
  warning: TriangleAlert,
  critical: CircleAlert,
  info: CircleAlert,
  neutral: Minus,
};

export function ComparisonTable({ result }: { result: AnalysisResult }) {
  const { comparisonId, compareWith } = useClaimWorkspace();
  const selected =
    result.matches.find((match) => match.claim.id === comparisonId) ?? result.matches[0];

  if (!selected) {
    return (
      <Panel className="px-6 py-10 text-center">
        <h3 className="text-base font-semibold text-foreground">No comparison to show</h3>
        <p className="mx-auto mt-1 max-w-xl text-sm text-muted-foreground">
          No historical claim reached the {result.threshold}% relevance threshold, so a side-by-side
          comparison would be misleading. The Overview tab explains why the closest cases differ.
        </p>
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelHeader
        icon={ArrowRightLeft}
        title="Similarity and difference analysis"
        description={`New claim ${result.input.referenceId} compared with ${selected.claim.id}.`}
        action={
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Historical claim">
            {result.matches.map((match) => (
              <button
                key={match.claim.id}
                type="button"
                aria-pressed={match.claim.id === selected.claim.id}
                onClick={() => compareWith(match.claim.id)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  match.claim.id === selected.claim.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-foreground hover:bg-accent",
                )}
              >
                {match.claim.id}
                <span className="ml-1.5 tabular-nums opacity-70">{match.score}%</span>
              </button>
            ))}
          </div>
        }
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5 sm:pl-6">Attribute</TableHead>
            <TableHead>New claim</TableHead>
            <TableHead>Historical claim ({selected.claim.id})</TableHead>
            <TableHead className="pr-5 sm:pr-6">Assessment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {selected.comparison.map((row) => (
            <TableRow key={row.attribute}>
              <TableCell className="pl-5 font-medium text-foreground sm:pl-6">
                {row.attribute}
              </TableCell>
              <TableCell className="min-w-40 whitespace-normal">{row.newValue}</TableCell>
              <TableCell className="min-w-40 whitespace-normal">{row.historicalValue}</TableCell>
              <TableCell className="pr-5 sm:pr-6">
                <ToneBadge tone={row.tone} icon={TONE_ICON[row.tone]}>
                  {row.assessment}
                </ToneBadge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {selected.whyNot ? (
        <p className="border-t bg-warning-soft/60 px-5 py-3 text-sm text-foreground sm:px-6">
          <span className="font-semibold text-warning-ink">Caution: </span>
          {selected.whyNot}
        </p>
      ) : null}
    </Panel>
  );
}
