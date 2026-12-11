import { z } from 'zod';

export const codeSchema = z
  .string()
  .trim()
  .min(8, 'Invitation code is required.')
  .max(64)
  .transform((v) => v.toUpperCase().replace(/\s+/g, ''));

export const ballotSelectionSchema = z.object({
  position_id: z.string().uuid(),
  candidate_id: z.string().uuid().nullable(),
});

export const submitBallotSchema = z.object({
  code: codeSchema,
  election_id: z.string().uuid(),
  selections: z.array(ballotSelectionSchema).min(1, 'At least one selection is required.'),
});

export const electionSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  starts_at: z.string().min(1),
  ends_at: z.string().min(1),
  results_visibility: z.enum(['hidden', 'live', 'published']).default('live'),
});

export const positionSchema = z.object({
  election_id: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
  allow_abstention: z.coerce.boolean().default(false),
});

export const candidateSchema = z.object({
  election_id: z.string().uuid(),
  position_id: z.string().uuid(),
  full_name: z.string().trim().min(2).max(200),
  department: z.string().trim().max(200).optional().or(z.literal('')),
  level: z.string().trim().max(100).optional().or(z.literal('')),
  details: z.string().trim().max(2000).optional().or(z.literal('')),
  photo_url: z.string().url().optional().or(z.literal('')),
});
