'use client';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="sheet narrow"><div className="inner"><div className="empty">
      <h3>Nimadir xato ketdi</h3><p>Internet aloqasini tekshirib, qayta urinib ko‘ring.</p>
      <button type="button" className="btn btn-primary" onClick={reset}>Qayta urinish</button>
    </div></div></main>
  );
}
