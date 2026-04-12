#!/usr/bin/env tsx
/**
 * Seed database for british-ohs-compliance-mcp.
 *
 * Creates data/database.db with UK OHS instruments, sections, scopes,
 * duty holders, hazard types, and EU basis mappings.
 *
 * Run: npm run seed
 */

import Database from 'better-sqlite3';
import { mkdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DB_PATH = join(__dirname, '..', 'data', 'database.db');

// Ensure data/ directory exists
const dataDir = dirname(DB_PATH);
if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });

// Remove existing DB if present
if (existsSync(DB_PATH)) {
  const { unlinkSync } = await import('fs');
  unlinkSync(DB_PATH);
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ──────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE instruments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    instrument_id TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    short_title TEXT,
    document_type TEXT NOT NULL CHECK(document_type IN ('statute','regulation','acop','guidance','standard','safety_bulletin')),
    legal_weight TEXT NOT NULL CHECK(legal_weight IN ('binding','quasi_binding','advisory','informative')),
    jurisdiction TEXT NOT NULL DEFAULT 'GB',
    ingestion_mode TEXT NOT NULL DEFAULT 'full_text' CHECK(ingestion_mode IN ('full_text','reference_only','metadata_stub')),
    license_basis TEXT NOT NULL CHECK(license_basis IN ('ogl_v3','metadata_stub')),
    year INTEGER,
    source_url TEXT,
    iso_catalogue_url TEXT,
    scope_statement TEXT,
    publication_date TEXT,
    equivalent_national_standards TEXT
  );

  CREATE TABLE instrument_scopes (
    instrument_id TEXT NOT NULL REFERENCES instruments(instrument_id),
    applicability_scope TEXT NOT NULL CHECK(applicability_scope IN (
      'general_ohs','offshore_general','offshore_oil_gas_specific',
      'offshore_wind_specific','marine_construction','diving','atex','lifting_and_work_at_height'
    ))
  );

  CREATE TABLE instrument_duty_holders (
    instrument_id TEXT NOT NULL REFERENCES instruments(instrument_id),
    duty_holder TEXT NOT NULL CHECK(duty_holder IN (
      'employer','operator','contractor','employee',
      'installation_manager','principal_contractor','designer'
    ))
  );

  CREATE TABLE instrument_hazard_types (
    instrument_id TEXT NOT NULL REFERENCES instruments(instrument_id),
    hazard_type TEXT NOT NULL CHECK(hazard_type IN (
      'confined_space','work_at_height','diving','atex','lifting',
      'noise','manual_handling','hazardous_substance','marine_collision'
    ))
  );

  CREATE TABLE sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    instrument_id TEXT NOT NULL REFERENCES instruments(instrument_id),
    section_ref TEXT NOT NULL,
    title TEXT,
    body TEXT NOT NULL
  );

  CREATE VIRTUAL TABLE sections_fts USING fts5(
    section_ref, title, body,
    content='sections', content_rowid='id',
    tokenize='porter unicode61'
  );

  CREATE TRIGGER sections_ai AFTER INSERT ON sections BEGIN
    INSERT INTO sections_fts(rowid, section_ref, title, body)
    VALUES (new.id, new.section_ref, new.title, new.body);
  END;

  CREATE TABLE eu_basis (
    uk_instrument_id TEXT NOT NULL REFERENCES instruments(instrument_id),
    eu_directive_id TEXT NOT NULL,
    eu_directive_citation TEXT NOT NULL,
    eurlex_url TEXT NOT NULL,
    transposition_relationship TEXT NOT NULL CHECK(transposition_relationship IN ('direct','partial','non_transposition')),
    notes TEXT
  );

  CREATE TABLE db_metadata (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// ── Helpers ─────────────────────────────────────────────────────────────

const insertInstrument = db.prepare(`
  INSERT INTO instruments (instrument_id, title, short_title, document_type, legal_weight,
    jurisdiction, ingestion_mode, license_basis, year, source_url, iso_catalogue_url,
    scope_statement, publication_date, equivalent_national_standards)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertScope = db.prepare(`INSERT INTO instrument_scopes (instrument_id, applicability_scope) VALUES (?, ?)`);
const insertDutyHolder = db.prepare(`INSERT INTO instrument_duty_holders (instrument_id, duty_holder) VALUES (?, ?)`);
const insertHazardType = db.prepare(`INSERT INTO instrument_hazard_types (instrument_id, hazard_type) VALUES (?, ?)`);
const insertSection = db.prepare(`INSERT INTO sections (instrument_id, section_ref, title, body) VALUES (?, ?, ?, ?)`);
const insertEuBasis = db.prepare(`INSERT INTO eu_basis (uk_instrument_id, eu_directive_id, eu_directive_citation, eurlex_url, transposition_relationship, notes) VALUES (?, ?, ?, ?, ?, ?)`);

interface Instrument {
  id: string;
  title: string;
  short_title: string | null;
  document_type: string;
  legal_weight: string;
  ingestion_mode: string;
  license_basis: string;
  year: number;
  source_url: string;
  scopes: string[];
  duty_holders: string[];
  hazard_types: string[];
  iso_catalogue_url?: string;
  scope_statement?: string;
  publication_date?: string;
  equivalent_national_standards?: string;
  sections: Array<{ ref: string; title: string; body: string }>;
}

function addInstrument(inst: Instrument) {
  insertInstrument.run(
    inst.id, inst.title, inst.short_title, inst.document_type, inst.legal_weight,
    'GB', inst.ingestion_mode, inst.license_basis, inst.year, inst.source_url,
    inst.iso_catalogue_url || null, inst.scope_statement || null,
    inst.publication_date || null, inst.equivalent_national_standards || null,
  );
  for (const scope of inst.scopes) insertScope.run(inst.id, scope);
  for (const dh of inst.duty_holders) insertDutyHolder.run(inst.id, dh);
  for (const ht of inst.hazard_types) insertHazardType.run(inst.id, ht);
  for (const sec of inst.sections) insertSection.run(inst.id, sec.ref, sec.title, sec.body);
}

// ── Seed Data ───────────────────────────────────────────────────────────

const seedTransaction = db.transaction(() => {

  // 1. HSWA 1974
  addInstrument({
    id: 'ukpga/1974/37',
    title: 'Health and Safety at Work etc. Act 1974',
    short_title: 'HSWA 1974',
    document_type: 'statute',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1974,
    source_url: 'https://www.legislation.gov.uk/ukpga/1974/37',
    scopes: ['general_ohs'],
    duty_holders: ['employer', 'employee', 'designer'],
    hazard_types: [],
    sections: [
      { ref: 's.1', title: 'Preliminary', body: 'This Act provides for securing the health, safety and welfare of persons at work, for protecting persons other than those at work from risks to health or safety arising from work activities, and for controlling the keeping and use of certain materials.' },
      { ref: 's.2', title: 'General duties of employers to their employees', body: 'It shall be the duty of every employer to ensure, so far as is reasonably practicable, the health, safety and welfare at work of all employees. This includes the provision and maintenance of plant and systems of work that are, so far as is reasonably practicable, safe and without risks to health; arrangements for ensuring, so far as is reasonably practicable, safety and absence of risks to health in connection with the use, handling, storage and transport of articles and substances; the provision of such information, instruction, training and supervision as is necessary to ensure, so far as is reasonably practicable, the health and safety at work of employees.' },
      { ref: 's.3', title: 'General duties of employers to persons other than employees', body: 'It shall be the duty of every employer to conduct their undertaking in such a way as to ensure, so far as is reasonably practicable, that persons not in their employment who may be affected thereby are not exposed to risks to their health or safety.' },
      { ref: 's.4', title: 'General duties of persons concerned with premises', body: 'This section imposes duties on each person who has, to any extent, control of premises, or of the means of access thereto or egress therefrom, or of any plant or substance in such premises. The duty is to take such measures as it is reasonable for a person in their position to take to ensure, so far as is reasonably practicable, that the premises, access, egress, plant and substances are safe and without risks to health.' },
      { ref: 's.7', title: 'General duties of employees at work', body: 'It shall be the duty of every employee while at work to take reasonable care for the health and safety of themselves and of other persons who may be affected by their acts or omissions at work; and to co-operate with their employer so far as is necessary to enable any duty or requirement imposed on the employer to be performed or complied with.' },
      { ref: 's.33', title: 'Offences', body: 'It is an offence for a person to fail to discharge a duty placed on them by the preceding sections. A person guilty of an offence under this section is liable on summary conviction to a fine, or on conviction on indictment to a fine or imprisonment or both.' },
    ],
  });

  // 2. Management of H&S at Work Regs 1999
  addInstrument({
    id: 'uksi/1999/3242',
    title: 'Management of Health and Safety at Work Regulations 1999',
    short_title: 'Management Regs 1999',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1999,
    source_url: 'https://www.legislation.gov.uk/uksi/1999/3242',
    scopes: ['general_ohs'],
    duty_holders: ['employer', 'employee'],
    hazard_types: [],
    sections: [
      { ref: 'reg.3', title: 'Risk assessment', body: 'Every employer shall make a suitable and sufficient assessment of the risks to the health and safety of employees to which they are exposed whilst they are at work, and the risks to the health and safety of persons not in their employment arising out of or in connection with the conduct by them of their undertaking, for the purpose of identifying the measures needed to comply with requirements and prohibitions imposed upon them.' },
      { ref: 'reg.4', title: 'Principles of prevention', body: 'Where an employer implements any preventive and protective measures, they shall do so on the basis of the principles specified in Schedule 1, which include avoiding risks, evaluating risks which cannot be avoided, adapting the work to the individual, replacing materials or processes with less hazardous alternatives, and giving collective protective measures priority over individual measures.' },
      { ref: 'reg.5', title: 'Health and safety arrangements', body: 'Every employer shall make and give effect to such arrangements as are appropriate, having regard to the nature of activities and the size of the undertaking, for the effective planning, organisation, control, monitoring and review of the preventive and protective measures.' },
      { ref: 'reg.10', title: 'Information for employees', body: 'Every employer shall provide employees with comprehensible and relevant information on the risks to their health and safety identified by the assessment, the preventive and protective measures, emergency procedures, and the identity of competent persons nominated to implement those procedures.' },
      { ref: 'reg.13', title: 'Capabilities and training', body: 'Every employer shall, in entrusting tasks to employees, take into account their capabilities as regards health and safety, and shall ensure that employees are provided with adequate health and safety training on being recruited and on being exposed to new or increased risks.' },
    ],
  });

  // 3. LOLER 1998
  addInstrument({
    id: 'uksi/1998/2307',
    title: 'Lifting Operations and Lifting Equipment Regulations 1998',
    short_title: 'LOLER 1998',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1998,
    source_url: 'https://www.legislation.gov.uk/uksi/1998/2307',
    scopes: ['general_ohs', 'lifting_and_work_at_height'],
    duty_holders: ['employer', 'contractor'],
    hazard_types: ['lifting'],
    sections: [
      { ref: 'reg.4', title: 'Strength and stability', body: 'Every employer shall ensure that lifting equipment is of adequate strength and stability for each load, having regard in particular to the stress induced at its mounting or fixing point.' },
      { ref: 'reg.6', title: 'Positioning and installation', body: 'Every employer shall ensure that lifting equipment is positioned or installed in such a way as to reduce to as low as is reasonably practicable the risk of the equipment or a load striking a person, or from a load drifting, falling freely or being released unintentionally.' },
      { ref: 'reg.8', title: 'Organisation of lifting operations', body: 'Every employer shall ensure that every lifting operation involving lifting equipment is properly planned by a competent person, appropriately supervised, and carried out in a safe manner.' },
      { ref: 'reg.9', title: 'Thorough examination and inspection', body: 'Every employer shall ensure that before lifting equipment is put into service for the first time it is thoroughly examined, and that lifting equipment which is exposed to conditions causing deterioration which is liable to result in dangerous situations is thoroughly examined at least every 6 months for accessories and 12 months for other equipment.' },
    ],
  });

  // 4. Work at Height Regs 2005
  addInstrument({
    id: 'uksi/2005/735',
    title: 'Work at Height Regulations 2005',
    short_title: 'Work at Height Regs 2005',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 2005,
    source_url: 'https://www.legislation.gov.uk/uksi/2005/735',
    scopes: ['general_ohs', 'lifting_and_work_at_height'],
    duty_holders: ['employer', 'contractor', 'employee'],
    hazard_types: ['work_at_height'],
    sections: [
      { ref: 'reg.4', title: 'Organisation and planning', body: 'Every employer shall ensure that work at height is properly planned, appropriately supervised, and carried out in a manner which is so far as is reasonably practicable safe. The planning shall include selection of work equipment and a risk assessment under regulation 3 of the Management Regulations.' },
      { ref: 'reg.6', title: 'Avoidance of risks from work at height', body: 'Every employer shall ensure that work is not carried out at height where it is reasonably practicable to carry out the work safely otherwise than at height. Where work at height cannot be avoided, sufficient work equipment for preventing a fall shall be used. Where the risk of a fall cannot be eliminated, sufficient work equipment shall be used to minimise the distance and consequences of a fall.' },
      { ref: 'reg.7', title: 'Selection of work equipment for work at height', body: 'Every employer shall select work equipment for work at height which is the most suitable, give collective protection measures priority over personal protection measures, and take account of the working conditions and risks to safety of persons at the place where the work equipment is to be used.' },
    ],
  });

  // 5. PUWER 1998
  addInstrument({
    id: 'uksi/1998/2306',
    title: 'Provision and Use of Work Equipment Regulations 1998',
    short_title: 'PUWER 1998',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1998,
    source_url: 'https://www.legislation.gov.uk/uksi/1998/2306',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: [],
    sections: [
      { ref: 'reg.4', title: 'Suitability of work equipment', body: 'Every employer shall ensure that work equipment is so constructed or adapted as to be suitable for the purpose for which it is used or provided.' },
      { ref: 'reg.5', title: 'Maintenance', body: 'Every employer shall ensure that work equipment is maintained in an efficient state, in efficient working order and in good repair.' },
      { ref: 'reg.9', title: 'Training', body: 'Every employer shall ensure that all persons who use work equipment have received adequate training for purposes of health and safety, including training in the methods which may be adopted when using the work equipment, any risks which such use may entail and precautions to be taken.' },
    ],
  });

  // 6. Confined Spaces Regs 1997
  addInstrument({
    id: 'uksi/1997/1713',
    title: 'Confined Spaces Regulations 1997',
    short_title: 'Confined Spaces Regs 1997',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1997,
    source_url: 'https://www.legislation.gov.uk/uksi/1997/1713',
    scopes: ['general_ohs'],
    duty_holders: ['employer', 'contractor'],
    hazard_types: ['confined_space'],
    sections: [
      { ref: 'reg.3', title: 'Duties', body: 'No person at work shall enter a confined space to carry out work for any purpose unless it is not reasonably practicable to achieve that purpose without such entry.' },
      { ref: 'reg.4', title: 'Emergency arrangements', body: 'No person at work shall enter or carry out work in a confined space unless suitable and sufficient arrangements have been made for the rescue of persons in the event of an emergency, whether or not arising out of a risk identified in the assessment.' },
    ],
  });

  // 7. COSHH 2002
  addInstrument({
    id: 'uksi/2002/2677',
    title: 'Control of Substances Hazardous to Health Regulations 2002',
    short_title: 'COSHH 2002',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 2002,
    source_url: 'https://www.legislation.gov.uk/uksi/2002/2677',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: ['hazardous_substance'],
    sections: [
      { ref: 'reg.6', title: 'Assessment of health risks', body: 'An employer shall not carry out work which is liable to expose any employees to any substance hazardous to health unless the employer has made a suitable and sufficient assessment of the risk created by that work and the steps that need to be taken to meet the requirements of these Regulations.' },
      { ref: 'reg.7', title: 'Prevention or control of exposure', body: 'Every employer shall ensure that the exposure of employees to substances hazardous to health is either prevented or, where this is not reasonably practicable, adequately controlled.' },
    ],
  });

  // 8. DSEAR 2002
  addInstrument({
    id: 'uksi/2002/2776',
    title: 'Dangerous Substances and Explosive Atmospheres Regulations 2002',
    short_title: 'DSEAR 2002',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 2002,
    source_url: 'https://www.legislation.gov.uk/uksi/2002/2776',
    scopes: ['general_ohs', 'atex'],
    duty_holders: ['employer'],
    hazard_types: ['atex'],
    sections: [
      { ref: 'reg.5', title: 'Risk assessment', body: 'Where a substance which creates a risk is or is liable to be present at the workplace, the employer shall make a suitable and sufficient assessment of the risks to employees arising from that substance.' },
      { ref: 'reg.6', title: 'Elimination or reduction of risks', body: 'Every employer shall ensure that risk is either eliminated or reduced so far as is reasonably practicable by measures consistent with the risk assessment and appropriate to the nature of the activity or operation.' },
    ],
  });

  // 9. Control of Noise at Work Regs 2005
  addInstrument({
    id: 'uksi/2005/1643',
    title: 'Control of Noise at Work Regulations 2005',
    short_title: 'Noise at Work Regs 2005',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 2005,
    source_url: 'https://www.legislation.gov.uk/uksi/2005/1643',
    scopes: ['general_ohs'],
    duty_holders: ['employer', 'employee'],
    hazard_types: ['noise'],
    sections: [
      { ref: 'reg.5', title: 'Assessment of exposure', body: 'An employer who carries out work which is liable to expose any employees to noise at or above a lower exposure action value shall make a suitable and sufficient assessment of the risk to the health and safety of those employees from that noise.' },
      { ref: 'reg.6', title: 'Elimination or control of exposure', body: 'The employer shall reduce the risk of damage to the hearing of employees from exposure to noise to the lowest level reasonably practicable.' },
    ],
  });

  // 10. Diving at Work Regs 1997
  addInstrument({
    id: 'uksi/1997/2776',
    title: 'Diving at Work Regulations 1997',
    short_title: 'Diving at Work Regs 1997',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1997,
    source_url: 'https://www.legislation.gov.uk/uksi/1997/2776',
    scopes: ['offshore_general', 'diving'],
    duty_holders: ['employer', 'contractor', 'employee'],
    hazard_types: ['diving'],
    sections: [
      { ref: 'reg.3', title: 'Duties of diving contractor', body: 'It shall be the duty of the diving contractor to ensure that the diving project is planned, managed and conducted in a manner which protects the health and safety of all persons taking part in the project and other persons who are, or could be, affected by the diving project.' },
      { ref: 'reg.5', title: 'Diving project plan', body: 'Before the commencement of any diving project, the diving contractor shall prepare a diving project plan and shall ensure the plan is available at the dive site before the commencement of and during the diving project.' },
      { ref: 'reg.6', title: 'Approved qualifications', body: 'No person shall dive in a diving project unless they hold a valid certificate of training or qualification approved by the Health and Safety Executive for the type of diving involved.' },
    ],
  });

  // 11. Offshore Installations (Safety Case) Regs 2005
  addInstrument({
    id: 'uksi/2005/3117',
    title: 'Offshore Installations (Safety Case) Regulations 2005',
    short_title: 'Safety Case Regs 2005',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 2005,
    source_url: 'https://www.legislation.gov.uk/uksi/2005/3117',
    scopes: ['offshore_oil_gas_specific'],
    duty_holders: ['operator', 'installation_manager'],
    hazard_types: [],
    sections: [
      { ref: 'reg.5', title: 'Requirement for safety case', body: 'No person shall operate an installation or, in the case of a non-production installation, move it into relevant waters unless a safety case for it has been accepted by the competent authority. The safety case shall contain such particulars as are necessary to demonstrate that all risks have been identified, their nature and likelihood assessed, and adequate measures taken.' },
      { ref: 'reg.6', title: 'Content of safety cases', body: 'A design notification shall contain particulars of the type of installation, its intended location, the activities planned, and a demonstration that the duty holder has established adequate arrangements for managing health and safety. The safety case must demonstrate that the management system is adequate to ensure compliance with statutory health and safety requirements.' },
      { ref: 'reg.12', title: 'Revision of safety cases', body: 'The duty holder shall ensure that the safety case for an installation is kept up to date and is revised as often as may be appropriate, and in any event the safety case shall be thoroughly reviewed at least every 5 years.' },
    ],
  });

  // 12. PPE at Work Regs 1992
  addInstrument({
    id: 'uksi/1992/2966',
    title: 'Personal Protective Equipment at Work Regulations 1992',
    short_title: 'PPE Regs 1992',
    document_type: 'regulation',
    legal_weight: 'binding',
    ingestion_mode: 'full_text',
    license_basis: 'ogl_v3',
    year: 1992,
    source_url: 'https://www.legislation.gov.uk/uksi/1992/2966',
    scopes: ['general_ohs'],
    duty_holders: ['employer', 'employee'],
    hazard_types: [],
    sections: [
      { ref: 'reg.4', title: 'Provision of PPE', body: 'Every employer shall ensure that suitable personal protective equipment is provided to each employee who may be exposed to a risk to their health or safety while at work except where and to the extent that such risk has been adequately controlled by other means which are equally or more effective.' },
      { ref: 'reg.10', title: 'Use of PPE', body: 'Every employer shall take all reasonable steps to ensure that any personal protective equipment provided to employees is properly used, and every employee shall use any personal protective equipment provided in accordance both with any training in the use of the PPE and the instructions respecting that use which have been provided.' },
    ],
  });

  // ── HSE Guidance (metadata stubs) ───────────────────────────────────

  addInstrument({
    id: 'hse/l113',
    title: 'Safe Use of Lifting Equipment: Approved Code of Practice and Guidance',
    short_title: 'L113 LOLER ACOP',
    document_type: 'acop',
    legal_weight: 'quasi_binding',
    ingestion_mode: 'metadata_stub',
    license_basis: 'ogl_v3',
    year: 2014,
    source_url: 'https://www.hse.gov.uk/pubns/priced/l113.pdf',
    scopes: ['general_ohs', 'lifting_and_work_at_height'],
    duty_holders: ['employer'],
    hazard_types: ['lifting'],
    sections: [
      { ref: 'overview', title: 'Overview', body: 'L113 is the Approved Code of Practice and guidance supporting the Lifting Operations and Lifting Equipment Regulations 1998 (LOLER). It provides practical guidance on how to comply with LOLER requirements for planning, supervision, and thorough examination of lifting equipment.' },
    ],
  });

  addInstrument({
    id: 'hse/l121',
    title: 'Safe Work at Height: Approved Code of Practice and Guidance',
    short_title: 'L121 Work at Height ACOP',
    document_type: 'acop',
    legal_weight: 'quasi_binding',
    ingestion_mode: 'metadata_stub',
    license_basis: 'ogl_v3',
    year: 2005,
    source_url: 'https://www.hse.gov.uk/pubns/priced/l121.htm',
    scopes: ['general_ohs', 'lifting_and_work_at_height'],
    duty_holders: ['employer'],
    hazard_types: ['work_at_height'],
    sections: [
      { ref: 'overview', title: 'Overview', body: 'L121 is the Approved Code of Practice and guidance on the Work at Height Regulations 2005. It covers organisation and planning, avoidance of work at height, selection of work equipment, and specific requirements for guardrails, working platforms, ladders, and personal fall protection systems.' },
    ],
  });

  addInstrument({
    id: 'hse/l101',
    title: 'Safe Work in Confined Spaces: Approved Code of Practice and Guidance',
    short_title: 'L101 Confined Spaces ACOP',
    document_type: 'acop',
    legal_weight: 'quasi_binding',
    ingestion_mode: 'metadata_stub',
    license_basis: 'ogl_v3',
    year: 2014,
    source_url: 'https://www.hse.gov.uk/pubns/priced/l101.pdf',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: ['confined_space'],
    sections: [
      { ref: 'overview', title: 'Overview', body: 'L101 provides the Approved Code of Practice and guidance on the Confined Spaces Regulations 1997. It covers the definition of a confined space, the requirement to avoid entry, safe systems of work, emergency procedures, and training requirements.' },
    ],
  });

  addInstrument({
    id: 'hse/l5',
    title: 'Control of Substances Hazardous to Health: Approved Code of Practice',
    short_title: 'L5 COSHH ACOP',
    document_type: 'acop',
    legal_weight: 'quasi_binding',
    ingestion_mode: 'metadata_stub',
    license_basis: 'ogl_v3',
    year: 2013,
    source_url: 'https://www.hse.gov.uk/pubns/priced/l5.pdf',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: ['hazardous_substance'],
    sections: [
      { ref: 'overview', title: 'Overview', body: 'L5 is the Approved Code of Practice and guidance on COSHH 2002. It covers assessment of health risks from hazardous substances, prevention and control of exposure, workplace exposure limits, health surveillance, and information and training requirements.' },
    ],
  });

  addInstrument({
    id: 'hse/hsg/65',
    title: 'Successful Health and Safety Management',
    short_title: 'HSG65',
    document_type: 'guidance',
    legal_weight: 'advisory',
    ingestion_mode: 'metadata_stub',
    license_basis: 'ogl_v3',
    year: 2013,
    source_url: 'https://www.hse.gov.uk/pubns/priced/hsg65.pdf',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: [],
    sections: [
      { ref: 'overview', title: 'Overview', body: 'HSG65 provides a framework for managing health and safety effectively using the Plan-Do-Check-Act model. It covers leadership, worker involvement, health and safety management systems, risk profiling, organising for health and safety, and implementing the plan.' },
    ],
  });

  // ── ISO Standards (metadata stubs) ──────────────────────────────────

  addInstrument({
    id: 'iso/45001-2018',
    title: 'Occupational Health and Safety Management Systems — Requirements with Guidance for Use',
    short_title: 'ISO 45001:2018',
    document_type: 'standard',
    legal_weight: 'informative',
    ingestion_mode: 'metadata_stub',
    license_basis: 'metadata_stub',
    year: 2018,
    source_url: 'https://www.iso.org/standard/45001.html',
    iso_catalogue_url: 'https://www.iso.org/standard/45001.html',
    scope_statement: 'Specifies requirements for an occupational health and safety management system to enable organisations to provide safe and healthy workplaces.',
    equivalent_national_standards: 'BS EN ISO 45001:2018',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: [],
    sections: [
      { ref: 'scope', title: 'Scope', body: 'This document specifies requirements for an OH&S management system to enable an organisation to proactively improve its OH&S performance in preventing injury and ill-health. It is intended to be applicable to any organisation regardless of its size, type and nature.' },
    ],
  });

  addInstrument({
    id: 'iso/45003-2021',
    title: 'Occupational Health and Safety Management — Psychological Health and Safety at Work',
    short_title: 'ISO 45003:2021',
    document_type: 'standard',
    legal_weight: 'informative',
    ingestion_mode: 'metadata_stub',
    license_basis: 'metadata_stub',
    year: 2021,
    source_url: 'https://www.iso.org/standard/64283.html',
    iso_catalogue_url: 'https://www.iso.org/standard/64283.html',
    scope_statement: 'Provides guidance on managing psychosocial risks within an occupational health and safety management system.',
    equivalent_national_standards: 'BS ISO 45003:2021',
    scopes: ['general_ohs'],
    duty_holders: ['employer'],
    hazard_types: [],
    sections: [
      { ref: 'scope', title: 'Scope', body: 'This document gives guidance on managing psychosocial risk within an OH&S management system based on ISO 45001. It enables organisations to prevent work-related injury and ill health of their workers and other interested parties.' },
    ],
  });

  // ── EU Basis Mappings ─────────────────────────────────────────────────

  insertEuBasis.run('ukpga/1974/37', '89/391/EEC', 'Council Directive 89/391/EEC (Framework Directive on Safety and Health at Work)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31989L0391', 'partial', 'HSWA 1974 predates the Framework Directive but UK law was updated to implement it through the Management Regulations 1999');
  insertEuBasis.run('uksi/1999/3242', '89/391/EEC', 'Council Directive 89/391/EEC (Framework Directive on Safety and Health at Work)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31989L0391', 'direct', 'Management of Health and Safety at Work Regulations 1999 directly transpose the Framework Directive requirements');
  insertEuBasis.run('uksi/2005/735', '2001/45/EC', 'Directive 2001/45/EC (Work at Height)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32001L0045', 'direct', 'Work at Height Regulations 2005 transpose the EU work at height requirements');
  insertEuBasis.run('uksi/2002/2776', '1999/92/EC', 'Directive 1999/92/EC (ATEX Workplace Directive)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:31999L0092', 'direct', 'DSEAR 2002 transposes the ATEX Workplace Directive for worker protection');
  insertEuBasis.run('uksi/1998/2307', '2009/104/EC', 'Directive 2009/104/EC (Use of Work Equipment)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0104', 'partial', 'LOLER 1998 partially transposes work equipment directive provisions relating to lifting');
  insertEuBasis.run('uksi/1998/2306', '2009/104/EC', 'Directive 2009/104/EC (Use of Work Equipment)', 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32009L0104', 'direct', 'PUWER 1998 transposes the EU work equipment directive');

  // ── Metadata ──────────────────────────────────────────────────────────

  db.prepare("INSERT INTO db_metadata (key, value) VALUES ('built_at', ?)").run(new Date().toISOString());
  db.prepare("INSERT INTO db_metadata (key, value) VALUES ('version', '0.1.0')").run();
  db.prepare("INSERT INTO db_metadata (key, value) VALUES ('seed_instrument_count', '19')").run();
});

seedTransaction();

// Report stats
const instrumentCount = (db.prepare('SELECT COUNT(*) as c FROM instruments').get() as { c: number }).c;
const sectionCount = (db.prepare('SELECT COUNT(*) as c FROM sections').get() as { c: number }).c;
const scopeCount = (db.prepare('SELECT COUNT(*) as c FROM instrument_scopes').get() as { c: number }).c;
const euBasisCount = (db.prepare('SELECT COUNT(*) as c FROM eu_basis').get() as { c: number }).c;

console.log('Database seeded successfully:');
console.log(`  Instruments: ${instrumentCount}`);
console.log(`  Sections: ${sectionCount}`);
console.log(`  Scope mappings: ${scopeCount}`);
console.log(`  EU basis entries: ${euBasisCount}`);
console.log(`  Path: ${DB_PATH}`);

db.close();
