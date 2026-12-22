/** Loading placeholder with shimmering bars; announced to screen readers as «Загрузка». */
import s from './States.module.css';

/** Props of {@link Skeleton}. */
export interface SkeletonProps {
  rows?: number;
}

/** Skeleton loader. */
export function Skeleton({ rows = 4 }: SkeletonProps) {
  return (
    <div className={s.skeleton} role="status" aria-label="Загрузка">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.bar} />
      ))}
    </div>
  );
}
