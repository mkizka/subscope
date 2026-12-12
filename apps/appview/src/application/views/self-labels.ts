import { isPlainObject } from "@atproto/lex";
import { selfLabels } from "@repo/client/com/atproto/label/defs";

import type { RecordDto } from "../dto/record-dto.js";

export const selfLabelValues = (record?: RecordDto): string[] => {
  const json = record?.json;
  if (!isPlainObject(json) || !selfLabels.matches(json.labels)) {
    return [];
  }
  return json.labels.values.map(({ val }) => val);
};
