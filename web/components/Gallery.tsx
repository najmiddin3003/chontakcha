'use client';

import { type ReactNode, useRef, useState } from 'react';
import { Icon } from './Icon';

export function Gallery({ images, title, children }: { images: string[]; title: string; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  if (!images.length) return <div className="gallery"><div style={{ aspectRatio: '1 / 0.86', display: 'grid', placeItems: 'center', color: '#9aa3b5' }}><Icon name="image" size={32} /></div><div className="tl">{children}</div></div>;
  return (
    <div>
      <div className="gallery">
        <div className="track" ref={track} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {images.map((src, i) => <img key={src} src={src} alt={i ? `${title}, ${i + 1}-rasm` : title} loading={i ? 'lazy' : 'eager'} decoding="async" />)}
        </div>
        <div className="tl">{children}</div>
        {images.length > 1 && <div className="dots">{images.map((src, i) => <i key={src} className={i === at ? 'on' : ''} />)}</div>}
      </div>
      {images.length > 1 && <div className="thumbs">{images.map((src, i) => (
        <button key={src} type="button" className={i === at ? 'on' : ''} aria-label={`${i + 1}-rasm`} onClick={() => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })}><img src={src} alt="" /></button>
      ))}</div>}
    </div>
  );
}
