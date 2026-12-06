/** Content registry: bands, modules, concepts and lessons. Adding a lesson = adding a file and registering it here. */
import { BANDS, MODULES } from './bands';
import { CONCEPT_BY_ID, CONCEPTS } from './concepts';
import { ALL_LESSONS } from './lessons/index';
import type { Lesson, ModuleDef } from './schema';

export const LESSONS: Lesson[] = [...ALL_LESSONS].sort((a, b) => a.band - b.band || moduleOrder(a.module) - moduleOrder(b.module) || a.order - b.order);
function moduleOrder(id: string) { return MODULES.find((m) => m.id === id)?.order ?? 99; }
const BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

export { BANDS, MODULES, CONCEPTS, CONCEPT_BY_ID };
export const getLesson = (id: string): Lesson | undefined => BY_ID[id];
export const moduleById = (id: string): ModuleDef | undefined => MODULES.find((m) => m.id === id);
export const modulesInBand = (band: number) => MODULES.filter((m) => m.band === band).sort((a, b) => a.order - b.order);
export const lessonsInModule = (id: string) => LESSONS.filter((l) => l.module === id);
export const lessonsInBand = (band: number) => LESSONS.filter((l) => l.band === band);
export const conceptName = (id: string) => CONCEPT_BY_ID[id]?.name ?? id;
export function nextLesson(id: string): Lesson | undefined { const i = LESSONS.findIndex((l) => l.id === id); return i >= 0 ? LESSONS[i + 1] : undefined; }
export const lessonsForConcept = (concept: string) => LESSONS.filter((l) => l.concepts.includes(concept));
