import { useMutation } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { DEMO_SCENARIOS, requestClaimAnalysis } from "@/lib/claims-api";
import {
  claimInputSchema,
  type AccidentType,
  type AnalysisResult,
  type ClaimInput,
  type EvidenceType,
  type LiabilityStatus,
  type PolicyType,
} from "@/lib/claim-types";

export interface ClaimFormState {
  referenceId: string;
  description: string;
  accidentType: AccidentType | "";
  policyType: PolicyType | "";
  location: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  damage: string[];
  liabilityStatus: LiabilityStatus | "";
  evidence: EvidenceType[];
}

export type FormErrors = Partial<Record<keyof ClaimFormState, string>>;
export type ResultTab = "overview" | "comparison" | "evidence";

const EMPTY_FORM: ClaimFormState = {
  referenceId: "",
  description: "",
  accidentType: "",
  policyType: "",
  location: "",
  vehicleMake: "",
  vehicleModel: "",
  vehicleYear: "",
  damage: [],
  liabilityStatus: "",
  evidence: [],
};

const FIELD_MESSAGES: Record<string, { field: keyof ClaimFormState; message: string }> = {
  referenceId: { field: "referenceId", message: "Enter a claim reference ID." },
  description: {
    field: "description",
    message: "Describe the accident in at least 15 characters.",
  },
  accidentType: { field: "accidentType", message: "Choose an accident type." },
  policyType: { field: "policyType", message: "Choose a policy type." },
  liabilityStatus: { field: "liabilityStatus", message: "Choose a liability status." },
  vehicleYear: { field: "vehicleYear", message: "Enter a valid vehicle year." },
};

function formFromClaim(claim: ClaimInput): ClaimFormState {
  return {
    ...EMPTY_FORM,
    ...claim,
    location: claim.location ?? "",
    vehicleMake: claim.vehicleMake ?? "",
    vehicleModel: claim.vehicleModel ?? "",
    vehicleYear: claim.vehicleYear?.toString() ?? "",
  };
}

interface WorkspaceValue {
  form: ClaimFormState;
  errors: FormErrors;
  result: AnalysisResult | null;
  isAnalyzing: boolean;
  activeScenarioId: string | null;
  completedSteps: string[];
  tab: ResultTab;
  comparisonId: string | null;
  updateField: <K extends keyof ClaimFormState>(key: K, value: ClaimFormState[K]) => void;
  loadSample: () => void;
  runScenario: (id: string) => void;
  analyze: () => void;
  reset: () => void;
  toggleStep: (id: string) => void;
  setTab: (tab: ResultTab) => void;
  compareWith: (claimId: string) => void;
}

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

export function ClaimWorkspaceProvider({ children }: { children: ReactNode }) {
  const [form, setForm] = useState<ClaimFormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [tab, setTab] = useState<ResultTab>("overview");
  const [comparisonId, setComparisonId] = useState<string | null>(null);

  const {
    mutate,
    isPending,
    reset: resetMutation,
  } = useMutation({
    mutationFn: requestClaimAnalysis,
    onSuccess: (data) => {
      setResult(data);
      setCompletedSteps([]);
      setTab("overview");
      setComparisonId(data.matches[0]?.claim.id ?? null);
    },
    onError: () => {
      toast.error("The claim could not be analyzed. Please try again.");
    },
  });

  const submit = useCallback(
    (input: ClaimInput) => {
      setErrors({});
      setResult(null);
      mutate(input);
    },
    [mutate],
  );

  const value = useMemo<WorkspaceValue>(
    () => ({
      form,
      errors,
      result,
      isAnalyzing: isPending,
      activeScenarioId,
      completedSteps,
      tab,
      comparisonId,
      updateField: (key, fieldValue) => {
        setForm((prev) => ({ ...prev, [key]: fieldValue }));
        setActiveScenarioId(null);
        setErrors((prev) => {
          const { [key]: _removed, ...rest } = prev;
          return rest;
        });
      },
      loadSample: () => {
        const sample = DEMO_SCENARIOS[0];
        if (!sample) return;
        setForm(formFromClaim(sample.claim));
        setErrors({});
        setResult(null);
        setActiveScenarioId(null);
        toast.success("Sample claim loaded. Press Analyze Claim to run it.");
      },
      runScenario: (id) => {
        const scenario = DEMO_SCENARIOS.find((item) => item.id === id);
        if (!scenario) return;
        setForm(formFromClaim(scenario.claim));
        setActiveScenarioId(id);
        submit(scenario.claim);
      },
      analyze: () => {
        const parsed = claimInputSchema.safeParse(form);
        if (parsed.success) {
          submit(parsed.data);
          return;
        }
        const next: FormErrors = {};
        for (const issue of parsed.error.issues) {
          const known = FIELD_MESSAGES[String(issue.path[0])];
          if (known) next[known.field] = known.message;
        }
        setErrors(next);
        toast.error("Please complete the highlighted fields.");
      },
      reset: () => {
        resetMutation();
        setForm(EMPTY_FORM);
        setErrors({});
        setResult(null);
        setActiveScenarioId(null);
        setCompletedSteps([]);
        setTab("overview");
        setComparisonId(null);
      },
      toggleStep: (id) => {
        setCompletedSteps((prev) =>
          prev.includes(id) ? prev.filter((step) => step !== id) : [...prev, id],
        );
      },
      setTab,
      compareWith: (claimId) => {
        setComparisonId(claimId);
        setTab("comparison");
      },
    }),
    [
      form,
      errors,
      result,
      isPending,
      activeScenarioId,
      completedSteps,
      tab,
      comparisonId,
      submit,
      resetMutation,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useClaimWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useClaimWorkspace must be used inside ClaimWorkspaceProvider");
  return value;
}
