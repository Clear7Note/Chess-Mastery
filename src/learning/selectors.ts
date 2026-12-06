import { CONCEPT_BY_ID } from '../content/concepts';
import type { CategoryId } from '../content/schema';

export const conceptCategory = (concept: string): CategoryId | undefined => CONCEPT_BY_ID[concept]?.category;
export const CONCEPT_CATEGORY: Record<string, CategoryId> = Object.fromEntries(Object.values(CONCEPT_BY_ID).map((c) => [c.id, c.category]));
