/**
 * Deterministic secret detection: provider-specific patterns plus a generic
 * high-entropy fallback. Runs entirely locally — secrets are NEVER transmitted.
 */

/** A known secret pattern. `entropy` is informational only. */
export interface SecretPattern {
  id: string;
  label: string;
  regex: RegExp;
}

/**
 * Curated provider patterns. Anchored where the format is unambiguous so false
 * positives stay low. Order matters only for which label is reported first.
 */
export const SECRET_PATTERNS: SecretPattern[] = [
  { id: "aws-access-key", label: "AWS Access Key ID", regex: /\b(?:AKIA|ASIA|AGPA|AIDA|AROA|ANPA|ANVA)[0-9A-Z]{16}\b/ },
  { id: "aws-secret-key", label: "AWS Secret Access Key", regex: /\b[A-Za-z0-9/+]{40}\b/ },
  { id: "github-token", label: "GitHub Token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b/ },
  { id: "github-pat", label: "GitHub fine-grained PAT", regex: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/ },
  { id: "stripe-secret", label: "Stripe Secret Key", regex: /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/ },
  { id: "stripe-restricted", label: "Stripe Restricted Key", regex: /\brk_(?:live|test)_[A-Za-z0-9]{16,}\b/ },
  { id: "google-api-key", label: "Google API Key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: "openai-key", label: "OpenAI API Key", regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/ },
  { id: "anthropic-key", label: "Anthropic API Key", regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { id: "slack-token", label: "Slack Token", regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { id: "slack-webhook", label: "Slack Webhook URL", regex: /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/]+/ },
  { id: "twilio-key", label: "Twilio API Key", regex: /\bSK[0-9a-fA-F]{32}\b/ },
  { id: "sendgrid-key", label: "SendGrid API Key", regex: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/ },
  { id: "private-key", label: "Private Key block", regex: /-----BEGIN (?:RSA |EC |OPENSSH |PGP |DSA )?PRIVATE KEY-----/ },
  { id: "jwt", label: "JSON Web Token", regex: /\bey[A-Za-z0-9_-]{10,}\.ey[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  { id: "npm-token", label: "npm Token", regex: /\bnpm_[A-Za-z0-9]{36}\b/ },
];

export interface SecretMatch {
  patternId: string;
  label: string;
  /** Value with the middle masked, safe to print. */
  masked: string;
}

/** Mask a secret for display: keep a few edge chars, hide the rest. */
export function maskSecret(value: string): string {
  if (value.length <= 8) return "*".repeat(value.length);
  return `${value.slice(0, 4)}${"*".repeat(Math.min(12, value.length - 8))}${value.slice(-4)}`;
}

/** Shannon entropy in bits per character. */
export function shannonEntropy(s: string): number {
  if (s.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const c of s) counts.set(c, (counts.get(c) ?? 0) + 1);
  let entropy = 0;
  for (const n of counts.values()) {
    const p = n / s.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

const PLACEHOLDER_RE = /^(?:your|my|the|changeme|change_me|example|placeholder|xxx+|todo|dummy|sample|test|<.*>|\.\.\.|none|null|undefined)$/i;

/** Does the value look like a non-secret placeholder? */
export function looksLikePlaceholder(value: string): boolean {
  const v = value.trim();
  if (v === "") return true;
  if (PLACEHOLDER_RE.test(v)) return true;
  // e.g. "your-api-key-here", "<token>", "REPLACE_WITH_..."
  if (/^(?:your|my|replace|change|example|placeholder)[-_ ]/i.test(v)) return true;
  if (/[-_]here$/i.test(v)) return true;
  return false;
}

export interface ScanOptions {
  entropyThreshold: number;
  entropyMinLength: number;
}

/**
 * Scan a single value for secrets. Returns the first provider match, or a
 * generic high-entropy match if the value is long & random enough and doesn't
 * look like a placeholder.
 */
export function scanValue(value: string, options: ScanOptions): SecretMatch | null {
  const v = value.trim();
  if (v === "" || looksLikePlaceholder(v)) return null;

  for (const pattern of SECRET_PATTERNS) {
    if (pattern.regex.test(v)) {
      return { patternId: pattern.id, label: pattern.label, masked: maskSecret(v) };
    }
  }

  // Generic high-entropy fallback for opaque tokens.
  const token = v.replace(/^["']|["']$/g, "");
  if (
    token.length >= options.entropyMinLength &&
    /^[A-Za-z0-9_\-+/=.]+$/.test(token) &&
    shannonEntropy(token) >= options.entropyThreshold
  ) {
    return {
      patternId: "high-entropy",
      label: "High-entropy string",
      masked: maskSecret(token),
    };
  }
  return null;
}
