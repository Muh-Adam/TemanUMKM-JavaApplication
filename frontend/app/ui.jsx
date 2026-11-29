export function Isian({ label, ...props }) {
  return (
    <label className="tu-field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

export function Nota({ judul, kicker = 'Ringkasan Nota', children, stempel }) {
  return (
    <section className="tu-nota" aria-live="polite">
      {stempel && <div className={`tu-stamp ${stempel.toLowerCase()}`}>{stempel}</div>}
      <div className="tu-nota-head">
        <p className="tu-nota-kicker">{kicker}</p>
        <h2>{judul}</h2>
      </div>
      {children}
    </section>
  );
}

export const Baris = ({ k, v, tebal, kecil }) => (
  <div className={`tu-nota-line${tebal ? ' tebal' : ''}${kecil ? ' kecil' : ''}`}>
    <span>{k}</span>
    <i />
    <b>{v}</b>
  </div>
);

export function NotaKosong({ children }) {
  return (
    <div className="tu-empty-nota">
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true" style={{ margin: '0 auto', display: 'block' }}>
        <path d="M4 2v20l3-2 2.5 2 2.5-2 2.5 2 2.5-2 3 2V2l-3 2-2.5-2-2.5 2-2.5-2-2.5 2L4 2Z" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </svg>
      <p>{children}</p>
    </div>
  );
}
