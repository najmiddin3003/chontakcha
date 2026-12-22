import type { CSSProperties } from 'react';
import icons from '@/lib/icons.json';

export type IconName = keyof typeof icons;

export function Icon({ name, size, className, style }: { name: IconName; size?: number; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={`ic${size && size !== 20 ? ` s${size}` : ''}${className ? ` ${className}` : ''}`} style={style}
      aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: icons[name] }} />
  );
}

export function Star({ on = true, size = 15 }: { on?: boolean; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={{ fill: on ? '#F59E0B' : '#DCE3EE', stroke: 'none', flexShrink: 0 }} dangerouslySetInnerHTML={{ __html: icons.star }} />;
}

export const Stars = ({ n, size }: { n: number; size?: number }) => (
  <span style={{ display: 'inline-flex', gap: 2 }} aria-label={`${n} / 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} on={i <= Math.round(n)} size={size} />)}</span>
);
