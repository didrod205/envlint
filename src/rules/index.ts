/** Registry of all rules, in report order. */

import type { Rule } from "./context.js";
import { missingKeys, extraKeys } from "./sync.js";
import {
  duplicateKey,
  emptyValue,
  invalidKey,
  lowercaseKey,
  placeholderValue,
  trailingWhitespace,
  unquotedSpaces,
} from "./syntax.js";
import { secretDetected } from "./secretScan.js";
import { schemaRules } from "./schema.js";

export const RULES_REGISTRY: Rule[] = [
  missingKeys,
  extraKeys,
  duplicateKey,
  invalidKey,
  emptyValue,
  placeholderValue,
  unquotedSpaces,
  trailingWhitespace,
  lowercaseKey,
  secretDetected,
  schemaRules,
];

export type { Rule, RuleContext } from "./context.js";
