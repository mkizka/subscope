import { asDid } from "@atproto/did";
import { isPlainObject } from "@atproto/lex";
import {
  asAtUriString,
  AtUri,
  isValidUri,
  normalizeDatetimeAlways,
  toDatetimeString,
} from "@atproto/syntax";
import type * as ComAtprotoLabelDefs from "@repo/client/com/atproto/label/defs";

import type { LabelDto } from "../dto/label-dto.js";
import type { RecordDto } from "../dto/record-dto.js";
import { selfLabelValues } from "./self-labels.js";

export const toLabelViews = (
  labels: LabelDto[] = [],
): ComAtprotoLabelDefs.Label[] =>
  labels.flatMap(({ src, uri, cid, val, cts }) =>
    isValidUri(uri)
      ? [
          {
            src: asDid(src),
            uri,
            cid: cid ?? undefined,
            val,
            cts: toDatetimeString(cts),
          },
        ]
      : [],
  );

export const toSelfLabelViews = (
  record?: RecordDto,
): ComAtprotoLabelDefs.Label[] => {
  const values = selfLabelValues(record);
  if (!record || values.length === 0) {
    return [];
  }
  const { json } = record;
  const cts = normalizeDatetimeAlways(
    isPlainObject(json) && typeof json.createdAt === "string"
      ? json.createdAt
      : "",
  );
  return values.map((val) => ({
    src: new AtUri(record.uri).did,
    uri: asAtUriString(record.uri),
    cid: record.cid,
    val,
    cts,
  }));
};
