const sensitiveLabels = new Set(["porn", "sexual", "nudity", "graphic-media"]);

export const hasSensitiveLabel = (labels?: string[]) =>
  !!labels?.some((label) => sensitiveLabels.has(label));
