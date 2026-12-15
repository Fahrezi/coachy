#!/usr/bin/env bash
set -euo pipefail

payload=$(cat)
cmd=$(printf '%s' "$payload" | jq -r '.tool_input.command // ""')

deny() {
  jq -n --arg reason "$1" '{
    systemMessage: "Blocked by project guard hook",
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: $reason
    }
  }'
  exit 0
}

# Root destructive delete.
if printf '%s' "$cmd" | grep -qE 'rm[[:space:]]+-[rR]f?[[:space:]]+/([[:space:]]|$|\*)'; then
  deny "Policy forbids destructive delete: $cmd"
fi

# Agents never deploy or set production secrets.
if printf '%s' "$cmd" | grep -qE 'wrangler[[:space:]]+deploy' && ! printf '%s' "$cmd" | grep -q -- '--dry-run'; then
  deny "Agents never deploy. Owner runs wrangler deploy manually: $cmd"
fi
if printf '%s' "$cmd" | grep -qE 'wrangler[[:space:]]+secret'; then
  deny "Agents never set secrets. Owner runs wrangler secret manually: $cmd"
fi
if printf '%s' "$cmd" | grep -qE 'wrangler[[:space:]]+d1' && printf '%s' "$cmd" | grep -q -- '--remote'; then
  deny "Agents never touch remote production D1: $cmd"
fi

# No force push / history rewrite.
if printf '%s' "$cmd" | grep -qE 'git[[:space:]]+push([^;&|]|\b)*(--force|-f)([[:space:]]|$)'; then
  deny "Policy forbids force-push: $cmd"
fi

exit 0
