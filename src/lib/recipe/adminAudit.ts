import type { Settings } from "./engine";

/** Every admin change to shared data (dictionary, rules, templates) is logged. */
export function withAdminAudit(s: Settings, text: string, at = new Date().toISOString()): Settings {
  return { ...s, adminAudit: [...(s.adminAudit ?? []), { at, by: s.userName, text }].slice(-500) };
}
