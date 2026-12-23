import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { FlaskConical, Search } from "lucide-react";
import { useRef, useState } from "react";

import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { matchesClaimQuery } from "@/lib/claim-search";
import { historicalClaimsQueryOptions } from "@/lib/claims-api";

function ClaimSearch() {
  const { data: claims = [] } = useQuery(historicalClaimsQueryOptions);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const trimmed = query.trim();
  const results =
    trimmed.length > 0 ? claims.filter((c) => matchesClaimQuery(c, trimmed)).slice(0, 5) : [];
  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <form
      role="search"
      className="relative w-full sm:max-w-xs"
      onSubmit={(event) => {
        event.preventDefault();
        void navigate({ to: "/history", search: trimmed.length > 0 ? { q: trimmed } : {} });
        close();
      }}
    >
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          if (!resultsRef.current?.contains(event.relatedTarget)) setOpen(false);
        }}
        placeholder="Search claims or reference, e.g. HC-004"
        aria-label="Search historical claims or enter a claim reference"
        className="h-10 bg-card pl-9"
      />
      {open && trimmed.length > 0 ? (
        <div
          ref={resultsRef}
          className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-lg border bg-popover shadow-card"
        >
          {results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">
              No historical claim matches "{trimmed}".
            </p>
          ) : (
            <ul>
              {results.map((claim) => (
                <li key={claim.id}>
                  <Link
                    to="/history"
                    search={{ claim: claim.id }}
                    onClick={close}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm outline-hidden transition-colors hover:bg-accent focus-visible:bg-accent"
                  >
                    <span className="min-w-0">
                      <span className="font-semibold text-foreground">{claim.id}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {claim.accidentType} · {claim.location} · {claim.policyType}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-brand">Open</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </form>
  );
}

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur-sm">
      <div className="flex flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <SidebarTrigger className="shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
              Claims Intelligence Workspace
            </h1>
            <p className="truncate text-sm text-muted-foreground">
              AI-powered historical claim analysis
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ClaimSearch />
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-warning/40 bg-warning-soft px-3 py-1.5 text-xs font-semibold text-warning-ink">
            <FlaskConical className="size-3.5" aria-hidden="true" />
            Demo environment
          </span>
        </div>
      </div>
    </header>
  );
}
