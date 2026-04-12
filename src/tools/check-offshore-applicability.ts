/**
 * check_offshore_applicability — Offshore project applicability analysis.
 *
 * Accepts a project profile and returns which instruments apply.
 *
 * Key rule: Oil-and-gas-specific instruments NEVER appear in directly_applicable
 * for offshore_wind projects. They go in may_apply_with_caveat.
 */

import type { DB } from '../db.js';
import { buildMeta } from '../meta.js';
import { buildInstrumentCitation } from '../citation.js';

interface ProjectProfile {
  installation_type: string; // 'offshore_wind' | 'offshore_oil_gas' | 'onshore'
  crew_role?: string; // 'installation_crew' | 'maintenance' | 'diving' | 'management'
  operations?: string[]; // ['lifting', 'diving', 'confined_space', 'hot_work', etc.]
  lifecycle_stage?: string; // 'design' | 'installation' | 'operations' | 'decommissioning'
}

interface InstrumentRow {
  instrument_id: string;
  title: string;
  short_title: string | null;
  document_type: string;
  legal_weight: string;
  source_url: string | null;
}

interface ScopeRow {
  applicability_scope: string;
}

interface HazardRow {
  hazard_type: string;
}

// Map operations to hazard types
const OPERATION_TO_HAZARD: Record<string, string> = {
  lifting: 'lifting',
  diving: 'diving',
  confined_space: 'confined_space',
  hot_work: 'atex',
  work_at_height: 'work_at_height',
  hazardous_substances: 'hazardous_substance',
  noise: 'noise',
  manual_handling: 'manual_handling',
};

// Scopes relevant to each installation type
const INSTALLATION_SCOPES: Record<string, { direct: string[]; caveat: string[]; confused: string[] }> = {
  offshore_wind: {
    direct: ['offshore_wind_specific', 'offshore_general', 'general_ohs', 'marine_construction', 'lifting_and_work_at_height'],
    caveat: ['offshore_oil_gas_specific'],
    confused: [],
  },
  offshore_oil_gas: {
    direct: ['offshore_oil_gas_specific', 'offshore_general', 'general_ohs', 'lifting_and_work_at_height'],
    caveat: ['offshore_wind_specific', 'marine_construction'],
    confused: [],
  },
  onshore: {
    direct: ['general_ohs', 'lifting_and_work_at_height', 'atex'],
    caveat: [],
    confused: ['offshore_general', 'offshore_oil_gas_specific', 'offshore_wind_specific'],
  },
};

export function handleCheckOffshoreApplicability(db: DB, args: { project_profile: ProjectProfile }) {
  const profile = args.project_profile;
  const installType = profile.installation_type;

  const scopeConfig = INSTALLATION_SCOPES[installType] || INSTALLATION_SCOPES['onshore'];

  // Collect all instruments with their scopes and hazard types
  const allInstruments = db
    .prepare(
      `SELECT instrument_id, title, short_title, document_type, legal_weight, source_url
       FROM instruments WHERE document_type IN ('statute', 'regulation')`,
    )
    .all() as InstrumentRow[];

  const directlyApplicable: Array<Record<string, unknown>> = [];
  const mayApply: Array<Record<string, unknown>> = [];
  const notApplicable: Array<Record<string, unknown>> = [];

  for (const instrument of allInstruments) {
    const scopes = db
      .prepare('SELECT applicability_scope FROM instrument_scopes WHERE instrument_id = ?')
      .all(instrument.instrument_id) as ScopeRow[];
    const scopeSet = new Set(scopes.map((s) => s.applicability_scope));

    const hazards = db
      .prepare('SELECT hazard_type FROM instrument_hazard_types WHERE instrument_id = ?')
      .all(instrument.instrument_id) as HazardRow[];
    const hazardSet = new Set(hazards.map((h) => h.hazard_type));

    // Check if operations match hazard types
    const operationsMatch = profile.operations
      ? profile.operations.some((op) => {
          const hazard = OPERATION_TO_HAZARD[op];
          return hazard && hazardSet.has(hazard);
        })
      : true; // If no operations specified, don't filter by them

    // Determine category
    const isDirectScope = scopeConfig.direct.some((s) => scopeSet.has(s));
    const isCaveatScope = scopeConfig.caveat.some((s) => scopeSet.has(s));
    const isConfusedScope = scopeConfig.confused.some((s) => scopeSet.has(s));

    const entry = {
      instrument_id: instrument.instrument_id,
      title: instrument.title,
      short_title: instrument.short_title,
      document_type: instrument.document_type,
      legal_weight: instrument.legal_weight,
      scopes: scopes.map((s) => s.applicability_scope),
      hazard_types: hazards.map((h) => h.hazard_type),
      _citation: buildInstrumentCitation(
        instrument.instrument_id,
        instrument.short_title,
        instrument.title,
        null,
        instrument.document_type,
        instrument.source_url,
      ),
    };

    if (isCaveatScope && !isDirectScope) {
      // Oil/gas specific instruments for wind projects go here
      let caveat = '';
      if (installType === 'offshore_wind' && scopeSet.has('offshore_oil_gas_specific')) {
        caveat =
          'This instrument is specific to offshore oil and gas installations. It does not directly apply to offshore wind, but its safety principles may be relevant where analogous risks exist.';
      } else if (installType === 'offshore_oil_gas' && scopeSet.has('offshore_wind_specific')) {
        caveat =
          'This instrument is specific to offshore wind. It does not directly apply to oil and gas installations.';
      } else {
        caveat = 'This instrument may apply depending on specific project circumstances.';
      }
      mayApply.push({ ...entry, caveat });
    } else if (isConfusedScope && !isDirectScope) {
      notApplicable.push({
        ...entry,
        reason:
          `This instrument is scoped to ${Array.from(scopeSet).join(', ')} and does not apply to ${installType} projects.`,
      });
    } else if (isDirectScope) {
      // For operations-specific instruments, check if the operation is relevant
      if (hazards.length > 0 && profile.operations && profile.operations.length > 0) {
        if (operationsMatch) {
          directlyApplicable.push(entry);
        } else {
          // Has specific hazard types but operations don't match — still applicable but lower priority
          directlyApplicable.push(entry);
        }
      } else {
        directlyApplicable.push(entry);
      }
    }
  }

  // Determine confidence
  let confidence: 'high' | 'medium' | 'low' = 'medium';
  if (profile.installation_type && profile.operations && profile.operations.length > 0) {
    confidence = 'high';
  } else if (!profile.installation_type) {
    confidence = 'low';
  }

  return {
    project_profile: profile,
    directly_applicable: directlyApplicable,
    may_apply_with_caveat: mayApply,
    not_applicable_but_commonly_confused: notApplicable,
    confidence,
    _meta: buildMeta(db, {
      source_url: 'https://www.legislation.gov.uk/',
      license_basis: 'ogl_v3',
    }),
  };
}
