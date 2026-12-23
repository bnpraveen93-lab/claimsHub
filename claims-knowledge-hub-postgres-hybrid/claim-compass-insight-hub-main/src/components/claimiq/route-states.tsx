import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";

export function RouteError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-xl border bg-card p-8 text-center shadow-card">
      <h2 className="text-lg font-semibold">This section didn't load</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The claim data could not be read. Try again in a moment.
      </p>
      <Button
        className="mt-4"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  return (
    <div className="rounded-xl border bg-card p-8 text-center shadow-card">
      <h2 className="text-lg font-semibold">Nothing here</h2>
      <p className="mt-1 text-sm text-muted-foreground">That record does not exist.</p>
      <Button asChild className="mt-4">
        <Link to="/">Back to New Claim Analysis</Link>
      </Button>
    </div>
  );
}
