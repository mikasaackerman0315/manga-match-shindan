type QuestionOption = { v?: unknown };
type QuestionDefinition = { id?: unknown; options?: QuestionOption[] };

export function sanitizeStoredAnswers(
  value: unknown,
  questions: QuestionDefinition[],
): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const source = value as Record<string, unknown>;
  const restored: Record<string, string[]> = {};
  for (const question of questions) {
    if (typeof question.id !== "string" || !Array.isArray(question.options)) continue;
    const allowed = new Set(question.options.map((option) => option.v).filter((item): item is string => typeof item === "string"));
    const answers = source[question.id];
    if (!Array.isArray(answers)) continue;
    const valid = [...new Set(answers.filter((item): item is string => typeof item === "string" && allowed.has(item)))];
    if (valid.length > 0) restored[question.id] = valid;
  }
  return restored;
}

export function hasBlockedReason(recommendation: unknown): boolean {
  if (!recommendation || typeof recommendation !== "object") return true;
  const reasons = (recommendation as { excludedReasons?: unknown }).excludedReasons;
  return Array.isArray(reasons) && reasons.length > 0;
}
