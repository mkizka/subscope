import { syntaxRule } from "../syntax-rule.js";

const DID_NAME = "/^(did|\\w+Did)$/";
const ANNOTATION = `:matches(Identifier[name=${DID_NAME}], TSPropertySignature[key.name=${DID_NAME}], PropertyDefinition[key.name=${DID_NAME}]) > TSTypeAnnotation`;

export default {
  rules: {
    "no-string-did": syntaxRule(
      `${ANNOTATION} > TSStringKeyword, ${ANNOTATION} > TSUnionType > TSStringKeyword`,
      "DIDをstringにせず、@atproto/didのDidを使ってください。DBや外部から受け取った値は、受け取った場所でasDidに通してください。",
    ),
  },
};
