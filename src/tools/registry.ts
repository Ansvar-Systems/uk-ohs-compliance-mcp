/**
 * Tool registry — registers all 11 tools with the MCP server.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import type { DB } from '../db.js';
import type { AboutContext } from './about.js';
import { handleAbout } from './about.js';
import { handleListSources } from './list-sources.js';
import { handleCheckDataFreshness } from './check-data-freshness.js';
import { handleGetRegulationGuide } from './get-regulation-guide.js';
import { handleSearchOhs } from './search-ohs.js';
import { handleGetOhsInstrument } from './get-ohs-instrument.js';
import { handleListDuties } from './list-duties.js';
import { handleListHazardControls } from './list-hazard-controls.js';
import { handleGetHseGuidance } from './get-hse-guidance.js';
import { handleGetEuBasis } from './get-eu-basis.js';
import { handleCheckOffshoreApplicability } from './check-offshore-applicability.js';

const TOOLS = [
  {
    name: 'about',
    description:
      'Returns server identity, capabilities, coverage summary, and available tools for the British OHS Compliance MCP.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'list_sources',
    description:
      'Lists all data sources with freshness, authority, license information, and instrument counts.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'check_data_freshness',
    description:
      'Returns per-source data age and staleness status (fresh/aging/stale).',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'get_regulation_guide',
    description:
      'Returns a structured guide with sections on Overview, Data Sources, Tool Usage Patterns, and Known Gaps.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'search_ohs',
    description:
      'Full-text search across UK OHS instruments (statutes, regulations, ACOPs, guidance). Supports scope expansion: passing applicability_scope="offshore_wind_specific" also returns offshore_general and general_ohs results, sorted by specificity. Pass applicability_scope_exact=true to disable expansion.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'Search query text',
        },
        applicability_scope: {
          type: 'string',
          description:
            'Filter by applicability scope. With expansion (default): offshore_wind_specific also returns offshore_general and general_ohs.',
          enum: [
            'general_ohs',
            'offshore_general',
            'offshore_oil_gas_specific',
            'offshore_wind_specific',
            'marine_construction',
            'diving',
            'atex',
            'lifting_and_work_at_height',
          ],
        },
        applicability_scope_exact: {
          type: 'boolean',
          description: 'If true, disable scope expansion and match only the exact scope.',
          default: false,
        },
        document_type: {
          type: 'string',
          description: 'Filter by document type.',
          enum: ['statute', 'regulation', 'acop', 'guidance', 'standard', 'safety_bulletin'],
        },
        hazard_type: {
          type: 'string',
          description: 'Filter by hazard type.',
          enum: [
            'confined_space',
            'work_at_height',
            'diving',
            'atex',
            'lifting',
            'noise',
            'manual_handling',
            'hazardous_substance',
            'marine_collision',
          ],
        },
        limit: {
          type: 'number',
          description: 'Maximum results to return (default 20, max 50).',
          default: 20,
        },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_ohs_instrument',
    description:
      'Retrieves a single OHS instrument by ID with all its sections. For full_text instruments returns complete text. For metadata_stub instruments returns metadata with a warning.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        instrument_id: {
          type: 'string',
          description:
            'Instrument identifier (e.g., "ukpga/1974/37" for HSWA 1974, "uksi/2005/735" for Work at Height Regs, "hse/l113" for LOLER ACOP).',
        },
      },
      required: ['instrument_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_duties',
    description:
      'Lists instruments where a specified duty holder has legal obligations. Supports scope expansion and optional topic filtering via FTS.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        duty_holder: {
          type: 'string',
          description: 'The duty holder role to query.',
          enum: [
            'employer',
            'operator',
            'contractor',
            'employee',
            'installation_manager',
            'principal_contractor',
            'designer',
          ],
        },
        applicability_scope: {
          type: 'string',
          description: 'Filter by applicability scope (with expansion by default).',
          enum: [
            'general_ohs',
            'offshore_general',
            'offshore_oil_gas_specific',
            'offshore_wind_specific',
            'marine_construction',
            'diving',
            'atex',
            'lifting_and_work_at_height',
          ],
        },
        applicability_scope_exact: {
          type: 'boolean',
          description: 'If true, disable scope expansion.',
          default: false,
        },
        topic: {
          type: 'string',
          description:
            'Optional topic keyword to filter relevant sections within matched instruments.',
        },
      },
      required: ['duty_holder'],
      additionalProperties: false,
    },
  },
  {
    name: 'list_hazard_controls',
    description:
      'Lists instruments and sections addressing a specified hazard type. Supports scope expansion.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        hazard_type: {
          type: 'string',
          description: 'The hazard type to query.',
          enum: [
            'confined_space',
            'work_at_height',
            'diving',
            'atex',
            'lifting',
            'noise',
            'manual_handling',
            'hazardous_substance',
            'marine_collision',
          ],
        },
        applicability_scope: {
          type: 'string',
          description: 'Filter by applicability scope (with expansion by default).',
          enum: [
            'general_ohs',
            'offshore_general',
            'offshore_oil_gas_specific',
            'offshore_wind_specific',
            'marine_construction',
            'diving',
            'atex',
            'lifting_and_work_at_height',
          ],
        },
        applicability_scope_exact: {
          type: 'boolean',
          description: 'If true, disable scope expansion.',
          default: false,
        },
      },
      required: ['hazard_type'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_hse_guidance',
    description:
      'Retrieves an HSE Approved Code of Practice (ACOP) or HSG guidance by ID. Returns metadata stub with source URL. Accepts IDs like "l113", "L113", "hsg/65".',
    inputSchema: {
      type: 'object' as const,
      properties: {
        guidance_id: {
          type: 'string',
          description:
            'HSE guidance identifier (e.g., "l113" for LOLER ACOP, "hsg/65" for Successful H&S Management).',
        },
      },
      required: ['guidance_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_eu_basis',
    description:
      'Returns the EU directive basis for a UK OHS instrument, including EUR-Lex URL and transposition relationship (direct/partial/non_transposition).',
    inputSchema: {
      type: 'object' as const,
      properties: {
        uk_instrument_id: {
          type: 'string',
          description:
            'UK instrument identifier (e.g., "uksi/2005/735" for Work at Height Regulations).',
        },
      },
      required: ['uk_instrument_id'],
      additionalProperties: false,
    },
  },
  {
    name: 'check_offshore_applicability',
    description:
      'Determines which OHS instruments apply to a specific offshore project profile. Returns directly_applicable, may_apply_with_caveat, and not_applicable_but_commonly_confused arrays. Oil-and-gas-specific instruments never appear in directly_applicable for offshore_wind projects.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        project_profile: {
          type: 'object',
          description: 'Project profile for applicability assessment.',
          properties: {
            installation_type: {
              type: 'string',
              description: 'Type of installation.',
              enum: ['offshore_wind', 'offshore_oil_gas', 'onshore'],
            },
            crew_role: {
              type: 'string',
              description: 'Role of the crew being assessed.',
              enum: ['installation_crew', 'maintenance', 'diving', 'management'],
            },
            operations: {
              type: 'array',
              description: 'List of operations being performed.',
              items: {
                type: 'string',
                enum: [
                  'lifting',
                  'diving',
                  'confined_space',
                  'hot_work',
                  'work_at_height',
                  'hazardous_substances',
                  'noise',
                  'manual_handling',
                ],
              },
            },
            lifecycle_stage: {
              type: 'string',
              description: 'Project lifecycle stage.',
              enum: ['design', 'installation', 'operations', 'decommissioning'],
            },
          },
          required: ['installation_type'],
          additionalProperties: false,
        },
      },
      required: ['project_profile'],
      additionalProperties: false,
    },
  },
];

export function registerTools(server: Server, db: DB, context?: AboutContext): void {
  const ctx: AboutContext = context || {
    version: '0.1.0',
    fingerprint: 'unknown',
    dbBuilt: new Date().toISOString(),
  };

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS,
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      let result: unknown;

      switch (name) {
        case 'about':
          result = handleAbout(db, ctx);
          break;
        case 'list_sources':
          result = handleListSources(db);
          break;
        case 'check_data_freshness':
          result = handleCheckDataFreshness(db);
          break;
        case 'get_regulation_guide':
          result = handleGetRegulationGuide(db, ctx.version);
          break;
        case 'search_ohs':
          result = handleSearchOhs(db, args as Parameters<typeof handleSearchOhs>[1]);
          break;
        case 'get_ohs_instrument':
          result = handleGetOhsInstrument(db, args as Parameters<typeof handleGetOhsInstrument>[1]);
          break;
        case 'list_duties':
          result = handleListDuties(db, args as Parameters<typeof handleListDuties>[1]);
          break;
        case 'list_hazard_controls':
          result = handleListHazardControls(
            db,
            args as Parameters<typeof handleListHazardControls>[1],
          );
          break;
        case 'get_hse_guidance':
          result = handleGetHseGuidance(db, args as Parameters<typeof handleGetHseGuidance>[1]);
          break;
        case 'get_eu_basis':
          result = handleGetEuBasis(db, args as Parameters<typeof handleGetEuBasis>[1]);
          break;
        case 'check_offshore_applicability':
          result = handleCheckOffshoreApplicability(
            db,
            args as Parameters<typeof handleCheckOffshoreApplicability>[1],
          );
          break;
        default:
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({ error: `Unknown tool: ${name}` }),
              },
            ],
            isError: true,
          };
      }

      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[tool:${name}] Error:`, message);
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({ error: message }),
          },
        ],
        isError: true,
      };
    }
  });
}
