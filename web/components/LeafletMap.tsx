'use client';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type { Point } from '@/lib/areas';

export type Pin = Point & { id: string; label: string; cheap?: boolean; title: string; active?: boolean };
export type MapProps = { pins: Pin[]; center: Point; me?: Point | null; zoom?: number; still?: boolean; fit?: boolean; onPin?: (id: string) => void };

export default function LeafletMap({ pins, center, me, zoom = 14, still, fit, onPin }: MapProps) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>(null);
  const layer = useRef<L.LayerGroup>(null);
  const click = useRef(onPin);
  click.current = onPin;
  const fitted = useRef('');

  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: !still, scrollWheelZoom: !still, dragging: !still || matchMedia('(pointer: fine)').matches, attributionControl: true });
    m.attributionControl.setPrefix('');
    m.setView([center.lat, center.lng], zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>' }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const resize = new ResizeObserver(() => m.invalidateSize());
    resize.observe(box.current!);
    return () => { resize.disconnect(); m.remove(); };
    // Xarita bir marta yaratiladi; belgilar pastdagi effektda yangilanadi.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current!, group = layer.current!;
    group.clearLayers();
    for (const p of pins) {
      const el = document.createElement('div');
      el.className = `pin${p.cheap ? ' cheap' : ''}${p.active ? ' sel' : ''}`;
      el.title = p.title;
      el.textContent = p.label;
      L.marker([p.lat, p.lng], { icon: L.divIcon({ html: el, className: 'pin-wrap', iconSize: [0, 0] }), zIndexOffset: p.active ? 1000 : p.cheap ? 500 : 0, keyboard: true, alt: p.title })
        .on('click', () => click.current?.(p.id)).addTo(group);
    }
    if (me) L.marker([me.lat, me.lng], { icon: L.divIcon({ html: '<div class="me-dot"></div>', className: 'pin-wrap', iconSize: [0, 0] }), interactive: false }).addTo(group);
    const key = pins.map((p) => p.id).sort().join();
    if (fit && pins.length && fitted.current !== key) {
      fitted.current = key;
      m.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { padding: [60, 60], maxZoom: 16 });
    }
  }, [pins, me, fit]);

  // Ustma-ust tushgan narxlar o'qilmaydi: muhimrog'i yozuv bilan, qolgani nuqta bo'lib turadi.
  useEffect(() => {
    const m = map.current!;
    const declutter = () => {
      const taken: DOMRect[] = [];
      const els = [...box.current!.querySelectorAll<HTMLElement>('.pin')];
      els.forEach((el) => el.classList.remove('dot', 'hid'));
      const weight = (el: HTMLElement) => (el.classList.contains('sel') ? 2 : el.classList.contains('cheap') ? 1 : 0);
      for (const [el, r] of els.map((el) => [el, el.getBoundingClientRect()] as const).sort((a, b) => weight(b[0]) - weight(a[0]))) {
        if (taken.some((t) => r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top)) el.classList.add('dot');
        else taken.push(r);
      }
      for (const el of els) {
        if (!el.classList.contains('dot')) continue;
        const r = el.getBoundingClientRect();
        if (taken.some((t) => r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top)) el.classList.add('hid');
      }
    };
    declutter();
    m.on('zoomend resize', declutter);
    return () => { m.off('zoomend resize', declutter); };
  }, [pins, me]);

  return <div ref={box} style={{ position: 'absolute', inset: 0 }} />;
}
