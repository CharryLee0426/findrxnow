import type { SaveStatus } from "@/components/assessment/result-view";
import {
  AGE_RANGES,
  HEALTH_CONDITIONS,
  isShimValue,
  QUESTION_STEPS,
  SHIM_ITEMS,
  type AssessmentAnswers,
  type HealthCondition,
} from "./assessment";
import {
  ASSESSMENT_SCENARIOS,
  MOCK_PROFILES,
  PROGRESS_PRESETS,
  SCENARIO_IDS,
  type MockProfileId,
  type ProgressPresetId,
  type ScenarioId,
} from "./mock-data";

/**
 * Query-string schema for /[lang]/internal/preview, so every QA state is a shareable URL, e.g.
 * /es/internal/preview?view=result&age=50-59&s=33332&c=nitrates&signedIn=0&save=saved
 */
export type PreviewSpec =
  | { view: "result"; answers: AssessmentAnswers; signedIn: boolean; save: SaveStatus }
  | { view: "flow"; prefill: ScenarioId | null; step: number | null; run: number }
  | { view: "dashboard"; user: MockProfileId; assessment: ScenarioId | null; progress: ProgressPresetId };

const SAVE_STATUSES: SaveStatus[] = ["idle", "saving", "saved", "linked", "local"];

export function scenarioAnswers(id: ScenarioId): AssessmentAnswers {
  const scenario = ASSESSMENT_SCENARIOS.find((s) => s.id === id) ?? ASSESSMENT_SCENARIOS[0];
  return { ...scenario.answers, conditions: [...scenario.answers.conditions] };
}

const isScenario = (value: string | null): value is ScenarioId =>
  value !== null && (SCENARIO_IDS as readonly string[]).includes(value);

export function previewQuery(spec: PreviewSpec): string {
  const params = new URLSearchParams({ view: spec.view });
  if (spec.view === "result") {
    params.set("age", spec.answers.age);
    params.set("s", SHIM_ITEMS.map((item) => spec.answers[item]).join(""));
    if (spec.answers.conditions.length) params.set("c", spec.answers.conditions.join(","));
    params.set("signedIn", spec.signedIn ? "1" : "0");
    params.set("save", spec.save);
  } else if (spec.view === "flow") {
    if (spec.prefill) params.set("prefill", spec.prefill);
    if (spec.step !== null) params.set("step", String(spec.step));
    params.set("run", String(spec.run));
  } else {
    params.set("user", spec.user);
    if (spec.assessment) params.set("assessment", spec.assessment);
    params.set("progress", spec.progress);
  }
  return params.toString();
}

export function parsePreview(params: URLSearchParams): PreviewSpec {
  const view = params.get("view");

  if (view === "flow") {
    const prefill = params.get("prefill");
    const step = Number.parseInt(params.get("step") ?? "", 10);
    return {
      view,
      prefill: isScenario(prefill) ? prefill : null,
      step: Number.isInteger(step) && step >= 0 && step < QUESTION_STEPS.length ? step : null,
      run: Number.parseInt(params.get("run") ?? "0", 10) || 0,
    };
  }

  if (view === "dashboard") {
    const user = params.get("user");
    const assessment = params.get("assessment");
    const progress = params.get("progress");
    return {
      view,
      user: user && user in MOCK_PROFILES ? (user as MockProfileId) : "google",
      assessment: isScenario(assessment) ? assessment : null,
      progress: progress && progress in PROGRESS_PRESETS ? (progress as ProgressPresetId) : "default",
    };
  }

  const fallback = scenarioAnswers("moderate");
  const age = params.get("age");
  const digits = (params.get("s") ?? "").split("").map(Number);
  const conditions = (params.get("c") ?? "")
    .split(",")
    .filter((c): c is HealthCondition => (HEALTH_CONDITIONS as readonly string[]).includes(c));
  const answers: AssessmentAnswers = {
    ...fallback,
    age: AGE_RANGES.find((range) => range === age) ?? fallback.age,
    conditions,
  };
  SHIM_ITEMS.forEach((item, i) => {
    if (isShimValue(digits[i])) answers[item] = digits[i];
  });
  const save = params.get("save") as SaveStatus | null;
  return {
    view: "result",
    answers,
    signedIn: params.get("signedIn") === "1",
    save: save && SAVE_STATUSES.includes(save) ? save : "saved",
  };
}

export function internalToolsEnabled() {
  return process.env.NODE_ENV !== "production" || process.env.ENABLE_INTERNAL_TOOLS === "true";
}
