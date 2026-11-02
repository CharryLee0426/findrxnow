export const SITE_NAME = "FindRxNow";

/**
 * Monitored support inbox, set with NEXT_PUBLIC_SUPPORT_EMAIL. Contact links stay hidden while it is empty,
 * so the site never points visitors at an address nobody reads.
 */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || null;

/**
 * Legal pages linked from the footer's bottom bar. None of them exist yet: each stays "#" until counsel
 * supplies the document and its page is published — then set the path here (e.g. "/legal/terms").
 */
export const LEGAL_LINKS = {
  terms: "#",
  privacy: "#",
  privacyPractices: "#",
  refunds: "#",
  medicalConsent: "#",
  california: "#",
  billOfRights: "#",
} as const;

/** Public sources behind the evidence and safety copy. */
export const EVIDENCE_LINKS = {
  mechanism: "https://pubmed.ncbi.nlm.nih.gov/1378650/",
  viagraLabel: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0b0be196-0c62-461c-94f4-9a35339b4501",
  cialisLabel: "https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=bcd8f8ab-81a2-4891-83db-24a0b0e25895",
  /** McMahon CG et al., J Sex Med 2013;10(9):2312–25 — dapoxetine added to a PDE5 inhibitor, 495 men. */
  dapoxetineTrial: "https://pubmed.ncbi.nlm.nih.gov/23845016/",
} as const;
