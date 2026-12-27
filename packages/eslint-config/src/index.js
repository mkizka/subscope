import { mkizka } from "@mkizka/eslint-config";

import { architecture } from "./configs/architecture.js";
import { atUri } from "./configs/at-uri.js";
import { condition } from "./configs/condition.js";
import { di } from "./configs/di.js";
import { did } from "./configs/did.js";
import { env } from "./configs/env.js";
import { params } from "./configs/params.js";
import { react } from "./configs/react.js";

export const config = [
  ...mkizka,
  ...architecture,
  ...atUri,
  ...condition,
  ...di,
  ...did,
  ...env,
  ...params,
  ...react,
];
