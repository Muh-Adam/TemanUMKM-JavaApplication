'use client';
import { useState } from 'react';
import { eksporExcel, rp } from './lib';

export default function Simpanan({ produk, setProduk, riwayat, setRiwayat, pegawai, kas, buka }) {
  const [galat, setGalat] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function unduh() {
    setGalat('');
    setInfo('');
    setLoading(true);
    try {
      await eksporExcel({
        produk: produk.map((p) => p.hasil),
        pegawai: pegawai.map(({ id, ...r }) => r),
        riwayat: riwayat.map(({ id, ...r }) => r),
        kas: kas.map(({ id, ...r }) => r),
      });
      setInfo('File Excel siap.');
    } catch (err) {
      setGalat(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="tu-single">
      {galat && <p className="tu-alert" role="alert">{galat}</p>}

      <fieldset className="tu-card">
        <div className="tu-card-head">
          <legend className="tu-legend">
            Produk tersimpan
            <span className="tu-badge-count">{produk.length}</span>
          </legend>
        </div>
        {produk.length === 0 && <p className="tu-help" style={{ marginBottom: 0 }}>Belum ada. Hitung sebuah produk, lalu tekan <b>Simpan produk ini</b>.</p>}
        {produk.length > 0 && (
          <ul className="tu-list">
            {produk.map((p) => (
              <li key={p.id}>
                <span className="tu-list-meta"><b>{p.nama}</b><small>Modal {rp(p.hasil.hppPerPorsi)} · jual {rp(p.hasil.hargaJualBulat)} · untung {rp(p.hasil.labaPerPorsi)}/porsi</small></span>
                <span className="tu-list-actions">
                  <button type="button" className="tu-btn-dashed" onClick={() => buka(p)}>Buka</button>
                  <button type="button" className="tu-btn-danger" onClick={() => setProduk((l) => l.filter((x) => x.id !== p.id))} aria-label={`Hapus ${p.nama}`}>Hapus</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <fieldset className="tu-card">
        <div className="tu-card-head">
          <legend className="tu-legend">
            Riwayat perhitungan
            <span className="tu-badge-count">{riwayat.length}</span>
          </legend>
        </div>
        {riwayat.length === 0 && <p className="tu-help" style={{ marginBottom: 0 }}>Setiap kali kamu menekan Hitung, catatannya muncul di sini (maksimal 50 terakhir).</p>}
        {riwayat.length > 0 && (
          <>
            <ul className="tu-list">
              {riwayat.slice(0, 20).map((r) => (
                <li key={r.id}>
                  <span className="tu-list-meta"><b>{r.namaProduk}</b><small>{r.waktu}</small></span>
                  <span className="tu-amount-stack">Modal {rp(r.hppPerPorsi)}<br /><strong>Jual {rp(r.hargaJual)}</strong></span>
                </li>
              ))}
            </ul>
            <div style={{ marginTop: 12 }}>
              <button type="button" className="tu-btn-danger" onClick={() => setRiwayat([])}>Hapus semua riwayat</button>
            </div>
          </>
        )}
      </fieldset>

      <fieldset className="tu-card">
        <div className="tu-card-head">
          <legend className="tu-legend">Ekspor ke Excel</legend>
        </div>
        <p className="tu-help">Berisi 5 lembar: Produk, Rincian biaya, Pegawai, Riwayat, dan Kas. Di HP, file dibuka lewat menu Bagikan sehingga bisa disimpan atau dikirim lewat WhatsApp.</p>
        <button className="tu-btn-primary" onClick={unduh} disabled={loading}>{loading ? 'Membuat file…' : 'Unduh Excel (.xlsx)'}</button>
        {info && <p className="tu-status-ok" role="status">{info}</p>}
      </fieldset>
    </div>
  );
}
