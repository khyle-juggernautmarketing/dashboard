export interface ActiveAccountDef {
  label: string;
  keywords: string[];
  exclude?: string[];
}

/** Canonical list of active ad accounts shown in the dashboard. */
export const ACTIVE_ACCOUNT_DEFS: ActiveAccountDef[] = [
  { label: "EXECUTIVE CONTRACTING", keywords: ["executive contracting"] },
  { label: "ICS CONSTRUCTION", keywords: ["ics roofing", "ics construction"] },
  { label: "UNION HOME IMPROVEMENT", keywords: ["union home improvement"] },
  { label: "TPR SERVICES, INC.", keywords: ["tpr services"] },
  { label: "PEAK EXTERIORS", keywords: ["peak exterior", "peak exteriors"] },
  {
    label: "FLORIDA EXTERIOR-INTERIOR",
    keywords: [
      "fl exterior interior",
      "florida exterior interior",
      "florida exterior-interior",
    ],
  },
  {
    label: "DW RESTORATIONS & REMODELING",
    keywords: ["dw restorations", "dw restoration"],
  },
  {
    label: "RSA ROOFING",
    keywords: ["rsa roofing"],
    exclude: ["windows"],
  },
  { label: "ALO GENERAL CONTRACTOR", keywords: ["alo general contractor"] },
  { label: "SKYLAND ROOFING", keywords: ["skyland"] },
  { label: "BLUE MONKEY", keywords: ["blue monkey"] },
  {
    label: "BLACKTREE ROOFING",
    keywords: ["blacktree", "black tree roofing"],
  },
  { label: "RSA WINDOWS", keywords: ["rsa windows"] },
  { label: "TEKTON RESTORATION", keywords: ["tekton"] },
  { label: "FLORES ROOFING", keywords: ["flores roofing"] },
  { label: "WEST COAST ROOFING LA", keywords: ["west coast roofing la"] },
  { label: "HIGHER ELEVATION ROOFING", keywords: ["higher elevation"] },
];

function normalizeAccountName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[,.&']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isActiveCampaignAccount(accountName: string): boolean {
  const normalized = normalizeAccountName(accountName);

  return ACTIVE_ACCOUNT_DEFS.some((def) => {
    const matched = def.keywords.some((keyword) =>
      normalized.includes(keyword),
    );

    if (!matched) {
      return false;
    }

    if (def.exclude?.some((term) => normalized.includes(term))) {
      return false;
    }

    return true;
  });
}

export function getActiveAccountLabel(accountName: string): string | null {
  const normalized = normalizeAccountName(accountName);

  for (const def of ACTIVE_ACCOUNT_DEFS) {
    const matched = def.keywords.some((keyword) =>
      normalized.includes(keyword),
    );

    if (!matched) {
      continue;
    }

    if (def.exclude?.some((term) => normalized.includes(term))) {
      continue;
    }

    return def.label;
  }

  return null;
}
