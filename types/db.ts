export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ElectionStatus = 'upcoming' | 'active' | 'suspended' | 'completed';
export type ResultsVisibility = 'hidden' | 'live' | 'published';
export type CodeStatus = 'unused' | 'used' | 'revoked' | 'expired';
export type AdminRole = 'admin' | 'super_admin';

export interface Profile {
  id: string;
  role: AdminRole;
  full_name: string | null;
  created_at: string;
}

export interface Election {
  id: string;
  title: string;
  description: string | null;
  status: ElectionStatus;
  starts_at: string;
  ends_at: string;
  results_visibility: ResultsVisibility;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Position {
  id: string;
  election_id: string;
  title: string;
  sort_order: number;
  allow_abstention: boolean;
  max_selections: number;
  created_at: string;
}

export interface Candidate {
  id: string;
  election_id: string;
  position_id: string;
  full_name: string;
  department: string | null;
  level: string | null;
  photo_url: string | null;
  details: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvitationCode {
  id: string;
  election_id: string;
  code_prefix: string;
  code_last4: string;
  status: CodeStatus;
  batch_id: string | null;
  created_at: string;
  used_at: string | null;
  revoked_at: string | null;
}

export interface Ballot {
  id: string;
  election_id: string;
  receipt_number: string;
  submitted_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name?: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface CandidateResult {
  candidate_id: string | null;
  candidate_name: string;
  photo_url: string | null;
  department: string | null;
  level: string | null;
  vote_count: number;
}

export interface PositionResult {
  position_id: string;
  position_title: string;
  sort_order: number;
  allow_abstention: boolean;
  total_votes: number;
  candidates: CandidateResult[];
  abstain_count: number;
}

export interface ElectionResults {
  election: Pick<Election, 'id' | 'title' | 'description' | 'status' | 'starts_at' | 'ends_at' | 'results_visibility'>;
  total_ballots: number;
  total_codes: number;
  used_codes: number;
  positions: PositionResult[];
}

export interface BallotSelectionInput {
  position_id: string;
  candidate_id: string | null; // null = abstain
}
