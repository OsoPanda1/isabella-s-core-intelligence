# Evidencia de integración — fases 1 y 2

## Grafo canónico de las cadenas intervenidas

### src/core/abx/engine.ts
Criticidad: P2
- L8: `import { ABX_POLICY_VERSION, authorize, policyCheck } from "./policy";`
- L9: `import { selectHeads } from "./registry";`
- L10: `import { consensusScore, decideFromScore } from "./scoring";`
- L11: `import type {`
- L17: `} from "./types";`
- L19: `export interface AbxInput {`
- L36: `export function createAbxContext(input: AbxInput): AbxRequestContext {`
- L80: `export async function runAbx(ctx: AbxRequestContext): Promise<AbxResult> {`
- L166: `export async function decide(input: AbxInput): Promise<AbxResult> {`

### src/core/abx/index.ts
Criticidad: P2
- L1: `export * from "./types";`
- L2: `export * from "./policy";`
- L3: `export * from "./scoring";`
- L4: `export * from "./registry";`
- L5: `export * from "./engine";`

### src/core/abx/policy.ts
Criticidad: P2
- L8: `import { DESTRUCTIVE_PATTERNS, SECRET_PATTERNS } from "@/lib/crown";`
- L9: `import type {`
- L14: `} from "./types";`
- L16: `export const ABX_POLICY_VERSION = "abx-1.0.0";`
- L19: `export const HUMAN_APPROVAL_CAPABILITY = "human:approval";`
- L21: `export function authorize(ctx: AbxRequestContext): AbxAuthorization {`
- L62: `export function scanProposal(proposal: AbxProposal): string[] {`
- L79: `export function policyCheck(`

### src/core/abx/registry.ts
Criticidad: P2
- L9: `import {`
- L16: `} from "@/lib/crown";`
- L17: `import { evidenceScore, weightedScore } from "./scoring";`
- L18: `import { scanProposal } from "./policy";`
- L19: `import type {`
- L26: `} from "./types";`
- L32: `export function crownRiskToAbx(risk: RiskLevel): AbxRisk {`
- L189: `export const ABX_HEADS: readonly AbxHead[] = Object.freeze([`
- L244: `export function selectHeads(capabilities: string[]): AbxHead[] {`

### src/core/abx/scoring.ts
Criticidad: P2
- L8: `import type { AbxDecision, AbxEvidence, AbxScores } from "./types";`
- L10: `export const ABX_WEIGHTS: Readonly<Record<keyof AbxScores, number>> = Object.freeze({`
- L19: `export const ABX_THRESHOLDS = Object.freeze({`
- L31: `export function weightedScore(scores: AbxScores): number {`
- L43: `export function evidenceScore(evidence: AbxEvidence[]): number {`
- L53: `export function consensusScore(values: number[]): number {`
- L61: `export function decideFromScore(`

### src/core/abx/types.ts
Criticidad: P2
- L8: `export type AbxRisk = "low" | "normal" | "high" | "critical";`
- L10: `export type AbxDecision =`
- L18: `export type AbxEvidenceKind = "source" | "tool" | "policy" | "test";`
- L20: `export interface AbxRequestContext {`
- L35: `export interface AbxEvidence {`
- L45: `export interface AbxProposal {`
- L55: `export interface AbxScores {`
- L64: `export interface AbxAssessment {`
- L76: `export interface AbxResult {`
- L96: `export interface AbxAuthorization {`
- L107: `export interface AbxHead {`

### src/routes/api/isabella.ts
Criticidad: P1
- L1: `import { createFileRoute } from "@tanstack/react-router";`
- L2: `import { z } from "zod";`
- L3: `import {`
- L16: `} from "@/lib/crown";`
- L17: `import { rateLimiter } from "@/lib/security/auth";`
- L47: `export const Route = createFileRoute("/api/isabella")({`

### src/lib/isabella-db.ts
Criticidad: P1
- L5: `import { supabase } from "@/integrations/supabase/client";`
- L6: `import type { Json } from "@/integrations/supabase/types";`
- L8: `export interface LedgerEntry {`
- L21: `export interface LedgerVerification {`
- L30: `export async function ledgerAppend(input: {`
- L48: `export async function ledgerList(limit = 120): Promise<LedgerEntry[]> {`
- L58: `export async function ledgerVerify(): Promise<LedgerVerification> {`
- L65: `export async function recordTelemetry(input: {`
- L83: `export interface TelemetryRow {`
- L92: `export async function telemetryList(limit = 200): Promise<TelemetryRow[]> {`
- L104: `export async function ensureConversation(presetId: string, title: string): Promise<string> {`
- L117: `export async function persistMessage(input: {`
- L142: `export interface ConversationRow {`
- L150: `export async function conversationList(limit = 40): Promise<ConversationRow[]> {`
- L160: `export interface StoredMessage {`
- L168: `export async function conversationMessages(conversationId: string): Promise<StoredMessage[]> {`
- L178: `export async function deleteConversation(id: string): Promise<void> {`
- L185: `export interface ArtifactRow {`
- L197: `export async function storeArtifact(input: {`
- L230: `export async function artifactList(kind?: "image" | "audio", limit = 40): Promise<ArtifactRow[]> {`
- L242: `export async function artifactUrl(path: string): Promise<string | null> {`
- L248: `export async function deleteArtifact(row: ArtifactRow): Promise<void> {`
- L256: `export interface SkillRow {`
- L270: `export async function skillList(): Promise<SkillRow[]> {`
- L279: `export async function skillUpsert(input: {`
- L322: `export async function skillToggle(id: string, status: "active" | "disabled"): Promise<void> {`
- L327: `export async function skillDelete(id: string): Promise<void> {`
- L332: `export interface SkillExecutionRow {`
- L343: `export async function executionList(limit = 30): Promise<SkillExecutionRow[]> {`
- L353: `export async function recordExecution(input: {`

### src/lib/auth.tsx
Criticidad: P1
- L5: `import type { Session, User } from "@supabase/supabase-js";`
- L6: `import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";`
- L7: `import { supabase } from "@/integrations/supabase/client";`
- L9: `export type AppRole = "sovereign" | "architect" | "operator";`
- L22: `export function AuthProvider({ children }: { children: ReactNode }) {`
- L81: `export function useAuth(): AuthState {`

### src/lib/useIsabellaAgent.ts
Criticidad: P1
- L8: `import { useCallback, useEffect, useRef, useState } from "react";`
- L9: `import {`
- L16: `} from "./crown-ui";`
- L17: `import { memory, type MemoryRecord } from "./agent/memory";`
- L18: `import { skillRegistry, type SkillWithStatus } from "./agent/skills";`
- L19: `import { pipeline, type PipelineStage } from "./agent/pipeline";`
- L20: `import { t, getLocale, setLocale, type Locale } from "../i18n";`
- L22: `export interface TerminalMessage {`
- L68: `export function useIsabellaAgent() {`

## Hallazgos confirmados
- `src/routes/api/isabella.ts:152`: inferencia utiliza un identificador retirado según catálogo autenticado. Impacto: integración no canónica. Confianza 1.00.
- `src/core/abx/registry.ts:92-98`: evidencia tipo test calculada a partir del deadline, sin ejecutar prueba. Impacto: certeza no respaldada. Confianza 1.00.
- `src/core/abx/registry.ts:261-264`: capacidad desconocida cae a SOPHIA. Impacto: whitelist no estricta. Confianza 1.00.
- `src/lib/useIsabellaAgent.ts:99-109`: conversación persistida solo en sessionStorage. Impacto: no corresponde a persistencia Cloud. Confianza 1.00.
- La consulta de Cloud devolvió servicio inaccesible. Estado de datos y permisos desplegados: UNKNOWN / NOT VERIFIED.
- LATAMV original implementa HKDF-SHA3-512 sobre secretos proporcionados; no contiene ML-KEM, X25519 ni ML-DSA. Confianza 1.00.

## Validación sintáctica
La comprobación de compilación previa informa build OK. No se concluye que todo el repositorio sea funcional; los módulos ajenos a estas cadenas no están certificados.