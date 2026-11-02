import { v } from "convex/values";
import { AGE_RANGES, HEALTH_CONDITIONS, SEVERITIES, SHIM_VALUES } from "../src/lib/assessment";
import { ORDER_STATUSES, type OrderStatus } from "../src/lib/billing";
import { locales } from "../src/lib/i18n/config";

function literals<T extends string | number>(values: readonly T[]) {
  return v.union(...values.map((value) => v.literal(value)));
}

export const localeValidator = literals(locales);
export const severityValidator = literals(SEVERITIES);
export const conditionValidator = literals(HEALTH_CONDITIONS);

export type { OrderStatus };
export const orderStatusValidator = literals(ORDER_STATUSES);

const shimValue = literals(SHIM_VALUES);

export const answersValidator = v.object({
  age: literals(AGE_RANGES),
  confidence: shimValue,
  firmness: shimValue,
  maintenance: shimValue,
  completion: shimValue,
  satisfaction: shimValue,
  conditions: v.array(conditionValidator),
});
