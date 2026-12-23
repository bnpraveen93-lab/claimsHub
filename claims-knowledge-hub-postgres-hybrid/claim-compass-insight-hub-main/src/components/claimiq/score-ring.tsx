import { cn } from "@/lib/utils";

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export type ScoreTone = "success" | "warning" | "neutral";

const STROKE: Record<ScoreTone, string> = {
  success: "stroke-success",
  warning: "stroke-warning",
  neutral: "stroke-muted-foreground/50",
};
const TEXT: Record<ScoreTone, string> = {
  success: "text-success",
  warning: "text-warning-ink",
  neutral: "text-muted-foreground",
};

export function ScoreRing({ score, tone }: { score: number; tone: ScoreTone }) {
  return (
    <div
      className="relative size-16 shrink-0"
      role="img"
      aria-label={`Similarity score ${score} percent`}
    >
      <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
        <circle cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="6" className="stroke-muted" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - score / 100)}
          className={cn("transition-[stroke-dashoffset] duration-500", STROKE[tone])}
        />
      </svg>
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums",
          TEXT[tone],
        )}
      >
        {score}%
      </span>
    </div>
  );
}
