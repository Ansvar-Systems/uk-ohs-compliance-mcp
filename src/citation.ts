/**
 * _citation envelope builder for the deterministic citation pipeline.
 *
 * Provides structured identifiers (canonical_ref, display_text, aliases)
 * that the platform's entity linker uses to match references in agent
 * responses to MCP tool results.
 */

export interface CitationMetadata {
  canonical_ref: string;
  display_text: string;
  aliases?: string[];
  source_url?: string;
  lookup: {
    tool: string;
    args: Record<string, string>;
  };
}

/**
 * Build citation metadata for any retrieval tool response.
 */
export function buildCitation(
  canonicalRef: string,
  displayText: string,
  toolName: string,
  toolArgs: Record<string, string>,
  sourceUrl?: string | null,
  aliases?: string[],
): CitationMetadata {
  return {
    canonical_ref: canonicalRef,
    display_text: displayText,
    ...(aliases && aliases.length > 0 && { aliases }),
    ...(sourceUrl && { source_url: sourceUrl }),
    lookup: {
      tool: toolName,
      args: toolArgs,
    },
  };
}

/**
 * Build citation for a UK OHS instrument section.
 *
 * canonical_ref patterns:
 *   UK statutes:      UK:<kebab-short-title>:<section-ref>  e.g. UK:hswa-1974:s.2
 *   UK regulations:   UK:<kebab-short-title>:<section-ref>  e.g. UK:loler-1998:reg.9
 *   HSE guidance:     UK:hse-guidance:<id>:<section-ref>
 *   ISO stubs:        ISO:<standard>:<year>
 *   EU reference:     EU:<directive-number>
 */
export function buildInstrumentCitation(
  instrumentId: string,
  shortTitle: string | null,
  fullTitle: string,
  sectionRef: string | null,
  documentType: string,
  sourceUrl: string | null,
): CitationMetadata {
  // Build kebab-case short name
  const kebab = (shortTitle || fullTitle)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  let canonicalRef: string;
  let displayText: string;

  if (instrumentId.startsWith('iso/')) {
    const parts = instrumentId.replace('iso/', '').split('-');
    canonicalRef = sectionRef
      ? `ISO:${parts[0]}:${parts[1]}:${sectionRef}`
      : `ISO:${parts[0]}:${parts[1]}`;
    displayText = sectionRef ? `${sectionRef}, ${fullTitle}` : fullTitle;
  } else if (instrumentId.startsWith('hse/')) {
    canonicalRef = sectionRef
      ? `UK:hse-guidance:${instrumentId.replace('hse/', '')}:${sectionRef}`
      : `UK:hse-guidance:${instrumentId.replace('hse/', '')}`;
    displayText = sectionRef ? `${sectionRef}, ${fullTitle}` : fullTitle;
  } else {
    // UK statute or regulation
    const prefix = documentType === 'statute' ? 's.' : 'reg.';
    if (sectionRef) {
      canonicalRef = `UK:${kebab}:${sectionRef}`;
      // Display: "Section 2, Health and Safety at Work etc. Act 1974"
      const refLabel = documentType === 'statute'
        ? `Section ${sectionRef.replace('s.', '')}`
        : `Regulation ${sectionRef.replace('reg.', '')}`;
      displayText = `${refLabel}, ${fullTitle}`;
    } else {
      canonicalRef = `UK:${kebab}`;
      displayText = fullTitle;
    }
  }

  const aliases: string[] = [];
  if (shortTitle && shortTitle !== fullTitle) aliases.push(shortTitle);

  const toolArgs: Record<string, string> = { instrument_id: instrumentId };

  return {
    canonical_ref: canonicalRef,
    display_text: displayText,
    ...(aliases.length > 0 && { aliases }),
    ...(sourceUrl && { source_url: sourceUrl }),
    lookup: {
      tool: 'get_ohs_instrument',
      args: toolArgs,
    },
  };
}

/**
 * Build citation for an EU directive basis entry.
 */
export function buildEuBasisCitation(
  euDirectiveId: string,
  euDirectiveCitation: string,
  eurlexUrl: string,
  ukInstrumentId: string,
): CitationMetadata {
  return {
    canonical_ref: `EU:${euDirectiveId}`,
    display_text: euDirectiveCitation,
    source_url: eurlexUrl,
    lookup: {
      tool: 'get_eu_basis',
      args: { uk_instrument_id: ukInstrumentId },
    },
  };
}
