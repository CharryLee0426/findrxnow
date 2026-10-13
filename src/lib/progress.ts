export type StepStatus = "complete" | "in_progress" | "not_started";

/** Treatment journey: online assessment → doctor recommendation → personalized treatment. */
export type TreatmentProgress = [StepStatus, StepStatus, StepStatus];

/**
 * Fixed for now: the assessment is done and the physician review is underway.
 * Replace with real care-team state once doctor review is implemented.
 */
export const CURRENT_PROGRESS: TreatmentProgress = ["complete", "in_progress", "not_started"];
