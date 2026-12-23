import { ClipboardList, FileText, Loader2, RotateCcw, Search } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ACCIDENT_TYPES,
  DAMAGE_OPTIONS,
  EVIDENCE_TYPES,
  LIABILITY_STATUSES,
  POLICY_TYPES,
  accidentTypeSchema,
  liabilityStatusSchema,
  policyTypeSchema,
} from "@/lib/claim-types";
import { cn } from "@/lib/utils";

import { Panel, PanelHeader } from "./primitives";
import { useClaimWorkspace } from "./workspace-context";

function Field({
  id,
  label,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  error: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-critical">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ChoiceSelect({
  id,
  value,
  options,
  placeholder,
  invalid,
  onChange,
}: {
  id: string;
  value: string;
  options: readonly string[];
  placeholder: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} aria-invalid={invalid} className="h-10 w-full bg-card">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function ClaimForm() {
  const { form, errors, updateField, analyze, loadSample, reset, isAnalyzing } =
    useClaimWorkspace();

  return (
    <Panel>
      <PanelHeader
        icon={ClipboardList}
        title="New Claim Analysis"
        description="Enter the claim details to compare it with historical claims."
        action={
          <Button type="button" variant="outline" size="sm" onClick={loadSample}>
            <FileText aria-hidden="true" />
            Load sample claim
          </Button>
        }
      />
      <form
        noValidate
        className="space-y-6 px-5 py-5 sm:px-6"
        onSubmit={(event) => {
          event.preventDefault();
          analyze();
        }}
      >
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <Field id="referenceId" label="Claim Reference ID" error={errors.referenceId}>
            <Input
              id="referenceId"
              value={form.referenceId}
              onChange={(event) => updateField("referenceId", event.target.value)}
              placeholder="e.g. CLM-2026-1042"
              aria-invalid={Boolean(errors.referenceId)}
              className="h-10 bg-card"
            />
          </Field>
          <Field id="accidentType" label="Accident type" error={errors.accidentType}>
            <ChoiceSelect
              id="accidentType"
              value={form.accidentType}
              options={ACCIDENT_TYPES}
              placeholder="Select accident type"
              invalid={Boolean(errors.accidentType)}
              onChange={(value) => {
                const parsed = accidentTypeSchema.safeParse(value);
                if (parsed.success) updateField("accidentType", parsed.data);
              }}
            />
          </Field>
          <Field id="policyType" label="Policy type" error={errors.policyType}>
            <ChoiceSelect
              id="policyType"
              value={form.policyType}
              options={POLICY_TYPES}
              placeholder="Select policy type"
              invalid={Boolean(errors.policyType)}
              onChange={(value) => {
                const parsed = policyTypeSchema.safeParse(value);
                if (parsed.success) updateField("policyType", parsed.data);
              }}
            />
          </Field>
          <Field id="liabilityStatus" label="Liability status" error={errors.liabilityStatus}>
            <ChoiceSelect
              id="liabilityStatus"
              value={form.liabilityStatus}
              options={LIABILITY_STATUSES}
              placeholder="Select liability status"
              invalid={Boolean(errors.liabilityStatus)}
              onChange={(value) => {
                const parsed = liabilityStatusSchema.safeParse(value);
                if (parsed.success) updateField("liabilityStatus", parsed.data);
              }}
            />
          </Field>
          <Field id="location" label="Loss location" error={undefined}>
            <Input
              id="location"
              value={form.location}
              onChange={(event) => updateField("location", event.target.value)}
              placeholder="City or region"
              className="h-10 bg-card"
            />
          </Field>
          <Field id="vehicleMake" label="Vehicle make" error={undefined}>
            <Input
              id="vehicleMake"
              value={form.vehicleMake}
              onChange={(event) => updateField("vehicleMake", event.target.value)}
              className="h-10 bg-card"
            />
          </Field>
          <Field id="vehicleModel" label="Vehicle model" error={undefined}>
            <Input
              id="vehicleModel"
              value={form.vehicleModel}
              onChange={(event) => updateField("vehicleModel", event.target.value)}
              className="h-10 bg-card"
            />
          </Field>
          <Field id="vehicleYear" label="Vehicle year" error={errors.vehicleYear}>
            <Input
              id="vehicleYear"
              type="number"
              min={1886}
              max={2100}
              step={1}
              value={form.vehicleYear}
              onChange={(event) => updateField("vehicleYear", event.target.value)}
              className="h-10 bg-card"
              aria-invalid={Boolean(errors.vehicleYear)}
            />
          </Field>
        </div>

        <Field id="description" label="Accident description" error={errors.description}>
          <Textarea
            id="description"
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe what happened, where, and which evidence is on file."
            rows={4}
            aria-invalid={Boolean(errors.description)}
            className="bg-card"
          />
        </Field>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-foreground">
              Vehicle damage
              <span className="ml-2 font-normal text-muted-foreground">Select all that apply</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {DAMAGE_OPTIONS.map((option) => {
                const selected = form.damage.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      updateField(
                        "damage",
                        selected
                          ? form.damage.filter((item) => item !== option)
                          : [...form.damage, option],
                      )
                    }
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                      selected
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-input bg-card text-foreground hover:border-brand/50 hover:bg-brand-soft",
                    )}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-foreground">
              Evidence available
              <span className="ml-2 font-normal text-muted-foreground">Tick what is on file</span>
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {EVIDENCE_TYPES.map((type) => {
                const id = `evidence-${type.replace(/\s+/g, "-").toLowerCase()}`;
                const checked = form.evidence.includes(type);
                return (
                  <div
                    key={type}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border bg-card px-3 py-2.5 transition-colors",
                      checked && "border-brand/50 bg-brand-soft/60",
                    )}
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      onCheckedChange={(next) =>
                        updateField(
                          "evidence",
                          next === true
                            ? [...form.evidence, type]
                            : form.evidence.filter((item) => item !== type),
                        )
                      }
                    />
                    <Label htmlFor={id} className="flex-1 cursor-pointer font-normal">
                      {type}
                    </Label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t pt-5">
          <Button
            type="submit"
            size="lg"
            disabled={isAnalyzing}
            className="bg-brand text-brand-foreground hover:bg-brand/90"
          >
            {isAnalyzing ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Search aria-hidden="true" />
            )}
            {isAnalyzing ? "Analyzing…" : "Analyze Claim"}
          </Button>
          <Button type="button" variant="ghost" size="lg" onClick={reset} disabled={isAnalyzing}>
            <RotateCcw aria-hidden="true" />
            Reset analysis
          </Button>
          <p className="text-xs text-muted-foreground sm:ml-auto">
            The analysis suggests where to look. It never decides the claim.
          </p>
        </div>
      </form>
    </Panel>
  );
}
