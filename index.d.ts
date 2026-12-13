// Types for child-support-guidelines. Each state's calc() takes and returns that state's own worksheet fields: see
// docs/INPUTS.md for the inputs, and STATES[code].headline for the result fields that carry the answer.

/** Two-letter codes of the states in this release (lower case). */
export type StateCode =
  | 'ak' | 'al' | 'ar' | 'az' | 'ca' | 'dc' | 'de' | 'ga' | 'ia' | 'id'
  | 'in' | 'ky' | 'me' | 'mo' | 'nd' | 'ne' | 'nm' | 'ny' | 'pa' | 'ri'
  | 'sc' | 'sd' | 'tn' | 'tx' | 'ut' | 'vt' | 'wa' | 'wi' | 'wy';

export interface StateSource { title: string; url: string; }

export interface StateInfo {
  code: StateCode;
  name: string;
  /** The guideline the engine implements. */
  rule: string;
  /** When the rules and tables in this release took effect. */
  effective: string;
  sources: readonly StateSource[];
  /** The guideline model, in a few words (income shares, percentage of income, ...). */
  model: string;
  /** Result fields that carry the answer; the other fields are the worksheet lines. */
  headline: readonly string[];
}

/** One state's result: the worksheet, line by line. Amounts are in the period of the input (see docs/INPUTS.md). */
export interface StateResult {
  /** Most states: the support amount. California: see basic/total; Texas: support/total; New York: total/monthly. */
  amount?: number | null;
  /** The parent who pays, as the engine names them ('A' / 'B' or 'Y' / 'O'), or null when no one pays. */
  payer?: string | null;
  /** Set when the input is incomplete (for example 'income'), instead of an amount. */
  error?: string;
  [line: string]: unknown;
}

/** A state's engine: the supportkept.com calculation file, unchanged. calc() is the worksheet; the other functions are its steps. */
export interface StateEngine {
  calc(input: Record<string, unknown>): StateResult;
  data?: Record<string, unknown>;
  [helper: string]: unknown;
}

export const STATES: Readonly<Record<StateCode, StateInfo>>;
export const STATE_CODES: readonly StateCode[];
/** Where the engines come from: the supportkept.com commit and the SHA-256 of each file. */
export const SOURCE: Readonly<{ site: string; commit: string; files: Readonly<Record<string, string>> }>;
export const VERSION: string;

/** The state's engine. Throws for a state that is not included yet. */
export function engine(state: StateCode | string): StateEngine;
/** The tables the state's engine reads (schedules, percentages, reserves), with their source and effective date. */
export function data(state: StateCode | string): Record<string, unknown> | null;
/** Runs the state's worksheet: the same as engine(state).calc(input). */
export function calculate(state: StateCode | string, input: Record<string, unknown>): StateResult;
/** Shared helpers of the site (rounding, amounts in words, 2026 federal tax estimate used by some states' net income). */
export const helpers: Record<string, unknown>;
