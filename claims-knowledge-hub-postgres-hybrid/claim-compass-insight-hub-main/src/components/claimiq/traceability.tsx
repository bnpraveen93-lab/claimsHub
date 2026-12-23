import { Link } from "@tanstack/react-router";
import { Link2 } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AnalysisResult } from "@/lib/claim-types";

import { Panel, PanelHeader } from "./primitives";

export function Traceability({ result }: { result: AnalysisResult }) {
  const cited = result.traceability.filter((item) => item.documentRef !== null).length;
  return (
    <Panel>
      <PanelHeader
        icon={Link2}
        title="Evidence traceability"
        description="Every finding points to the claim and document it came from. Review the source before acting."
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5 sm:pl-6">Finding</TableHead>
            <TableHead>Source claim</TableHead>
            <TableHead className="pr-5 sm:pr-6">Document reference</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {result.traceability.map((item) => (
            <TableRow key={`${item.claimId ?? "form"}-${item.documentRef ?? item.finding}`}>
              <TableCell className="min-w-64 pl-5 whitespace-normal text-foreground sm:pl-6">
                {item.finding}
              </TableCell>
              <TableCell>
                {item.claimId ? (
                  <Link
                    to="/history"
                    search={{ claim: item.claimId }}
                    className="font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    {item.claimId}
                  </Link>
                ) : (
                  <span className="text-muted-foreground">{item.basis}</span>
                )}
              </TableCell>
              <TableCell className="pr-5 sm:pr-6">
                {item.claimId && item.documentRef ? (
                  <span className="inline-block rounded border bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                    {item.claimId} / {item.documentRef}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">No document on file</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="border-t px-5 py-3 text-xs text-muted-foreground sm:px-6">
        {cited > 0
          ? `${cited} historical documents cited. Findings without a document are based only on the submitted claim form and are labelled as such.`
          : "No historical documents are cited because no precedent was relevant enough. ClaimIQ does not invent evidence where no source exists."}
      </p>
    </Panel>
  );
}
