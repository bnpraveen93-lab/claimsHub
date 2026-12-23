import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Bot, Send } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { PageIntro, Panel, PanelHeader } from "@/components/claimiq/primitives";
import { askAssistant, listClaims } from "@/lib/claims-api";

export const Route = createFileRoute("/assistant")({
  head: () => ({ meta: [{ title: "Claims Assistant | ClaimIQ" }] }),
  component: Assistant,
});

function Assistant() {
  const [question, setQuestion] = useState("");
  const [claimId, setClaimId] = useState("");
  const claims = useQuery({ queryKey: ["assistant-claim-options"], queryFn: () => listClaims() });
  const ask = useMutation({ mutationFn: askAssistant });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) return;
    ask.mutate({
      question: trimmedQuestion,
      ...(claimId ? { claimId: Number(claimId) } : {}),
    });
  }

  return (
    <div className="space-y-6">
      <PageIntro
        title="Claims Assistant"
        description="Ask about the synthetic historical dataset or retrieve structured facts for a specific claim."
      />

      <Panel>
        <PanelHeader
          icon={Bot}
          title="Prototype assistant"
          description="This endpoint retrieves stored facts; no AI model is connected."
        />
        <form className="space-y-4 p-5 sm:p-6" onSubmit={submit}>
          <div className="space-y-1.5">
            <label htmlFor="assistantQuestion" className="text-sm font-medium">
              Question *
            </label>
            <textarea
              id="assistantQuestion"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              required
              maxLength={1000}
              placeholder="For example: Summarize the investigation facts for this claim."
              className="min-h-28 w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="assistantClaim" className="text-sm font-medium">
              Historical claim (optional)
            </label>
            <select
              id="assistantClaim"
              value={claimId}
              onChange={(event) => setClaimId(event.target.value)}
              className="h-10 w-full rounded-md border bg-background px-3 text-sm sm:max-w-lg"
            >
              <option value="">General dataset question</option>
              {(claims.data ?? []).map((claim) => (
                <option key={claim.id} value={claim.id}>
                  {claim.claimNumber} · {claim.lossType} · {claim.status}
                </option>
              ))}
            </select>
            {claims.error ? (
              <p role="alert" className="text-sm text-critical">
                Claims could not be loaded: {claims.error.message}
              </p>
            ) : null}
          </div>
          {ask.error ? (
            <p
              role="alert"
              className="rounded-lg border border-critical/30 bg-critical-soft p-3 text-sm"
            >
              The assistant request failed: {ask.error.message}
            </p>
          ) : null}
          <Button type="submit" disabled={ask.isPending || question.trim().length === 0}>
            <Send aria-hidden="true" />
            {ask.isPending ? "Looking up facts…" : "Submit question"}
          </Button>
        </form>

        {ask.data ? (
          <section className="space-y-4 border-t bg-muted/30 p-5 sm:p-6" aria-live="polite">
            <div>
              <h3 className="font-semibold">Response</h3>
              <p className="mt-1 text-sm">{ask.data.answer}</p>
            </div>
            {ask.data.historicalClaimsAvailable !== undefined ? (
              <p className="text-sm text-muted-foreground">
                Resolved historical claims available: {ask.data.historicalClaimsAvailable}
              </p>
            ) : null}
            {ask.data.claimNumber ? (
              <div>
                <h3 className="font-semibold">Retrieved facts · {ask.data.claimNumber}</h3>
                <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
                  {Object.entries(ask.data.historicalFacts ?? {}).map(([label, value]) => (
                    <div key={label} className="rounded-lg border bg-card p-3">
                      <dt className="text-xs capitalize text-muted-foreground">{label}</dt>
                      <dd className="mt-1">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
            <p className="text-xs text-muted-foreground">{ask.data.disclaimer}</p>
          </section>
        ) : null}
      </Panel>
    </div>
  );
}
