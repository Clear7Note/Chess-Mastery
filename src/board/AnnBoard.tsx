import { useMemo } from 'react';
import { useLearner } from '../learning/store';
import { resolveAnnotations } from './annotations';
import { Board, type BoardProps } from './Board';

/** Board that takes annotation specs (the lesson mini-language) and the learner's display settings. */
export function AnnBoard({ ann, ...rest }: Omit<BoardProps, 'annotations'> & { ann?: string[] }) {
  const coords = useLearner((s) => s.settings.coords);
  const prims = useMemo(() => resolveAnnotations(ann, rest.fen).prims, [ann, rest.fen]);
  return <Board showCoords={coords} {...rest} annotations={prims} />;
}
