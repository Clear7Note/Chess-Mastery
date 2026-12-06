import type { Beat, Lesson } from '../schema';

/** A synchronized teaching sentence with its annotations. */
export const b = (text: string, ...ann: string[]): Beat => (ann.length ? { text, ann } : { text });

/** Fills in the schema version and review status shared by every authored lesson in this build. */
export function defineLesson(l: Omit<Lesson, 'schema' | 'review'> & { review?: Lesson['review'] }): Lesson {
  return { schema: 1, review: 'ai-authored-engine-verified', ...l };
}
