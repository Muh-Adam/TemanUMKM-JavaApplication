'use client';
import { useState } from 'react';
import { Isian, Nota, Baris, NotaKosong } from './ui';
import { angka, kirim, rp } from './lib';

const kosong = { nama: '', jabatan: '', jenis: 'TETAP', gajiPokok: '', tunjangan: '', upahHarian: '', hariKerja: '', tarifJam: '', jamPerMinggu: '' };
const LABEL = { TETAP: 'Tetap', HARIAN: 'Harian', PARUH_WAKTU: 'Paruh waktu' };

export default function Pegawai({ pegawai, setPegawai, pakaiGaji }) {
  const [f, setF] = useState(kosong);
  const [hasil, setHasil] = useState(null);
  const [galat, setGalat] = useState('');
  const [loading, setLoading] = useState(false);
  const isi = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const angkaInput = (label, k, extra = {}) => (
    <Isian label={label} type="number" inputMode="decimal" min="0" value={f[k]} onChange={isi(k)} {...extra} />
  );

  function tambah(e) {
    e.preventDefault();
    if (!f.nama.trim()) return setGalat('Nama pegawai wajib diisi.');
    setGalat('');
    setPegawai((l) => [
      ...l,
      {
        id: Date.now(), nama: f.nama.trim(), jabatan: f.jabatan.trim(), jenis: f.jenis,
        gajiPokok: angka(f.gajiPokok), tunjangan: angka(f.tunjangan), upahHarian: angka(f.upahHarian),
        hariKerja: Math.round(angka(f.hariKerja)), tarifJam: angka(f.tarifJam), jamPerMinggu: angka(f.jamPerMinggu),
      },
    ]);
    setF({ ...kosong, jenis: f.jenis });
    setHasil(null);
  }

  function hapus(id) {
    setPegawai((l) => l.filter((p) => p.id !== id));
    setHasil(null);
  }

  async function hitung() {
    setGalat('');
    setLoading(true);
    try {
      setHasil(await kirim('pegawai/hitung', pegawai.map(({ id, ...r }) => r)));
    } catch (err) {
      setGalat(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="tu-grid-two">
      <div className="tu-stack">
        {galat && <p className="tu-alert" role="alert">{galat}</p>}
        <form onSubmit={tambah}>
          <fieldset className="tu-card">
            <div className="tu-card-head">
              <legend className="tu-legend">Tambah pegawai</legend>
            </div>
            <p className="tu-help">Catat pegawai tetap, harian, atau paruh waktu untuk menghitung beban gaji bulanan.</p>
            <div className="tu-fields-3">
              <Isian label="Nama" value={f.nama} onChange={isi('nama')} />
              <Isian label="Jabatan (boleh kosong)" value={f.jabatan} onChange={isi('jabatan')} />
              <label className="tu-field">
                <span>Jenis pegawai</span>
                <select value={f.jenis} onChange={isi('jenis')}>
                  <option value="TETAP">Tetap (gaji bulanan)</option>
                  <option value="HARIAN">Harian</option>
                  <option value="PARUH_WAKTU">Paruh waktu (per jam)</option>
                </select>
              </label>
            </div>
            <div className="tu-fields-2" style={{ marginTop: 12 }}>
              {f.jenis === 'TETAP' && <>{angkaInput('Gaji pokok (Rp)', 'gajiPokok')}{angkaInput('Tunjangan (Rp)', 'tunjangan')}</>}
              {f.jenis === 'HARIAN' && <>{angkaInput('Upah per hari (Rp)', 'upahHarian')}{angkaInput('Hari kerja sebulan', 'hariKerja', { max: 31 })}</>}
              {f.jenis === 'PARUH_WAKTU' && <>{angkaInput('Tarif per jam (Rp)', 'tarifJam')}{angkaInput('Jam kerja per minggu', 'jamPerMinggu')}</>}
            </div>
            <div style={{ marginTop: 14 }}>
              <button className="tu-btn-dashed">+ Tambah ke daftar</button>
            </div>
          </fieldset>
        </form>

        <fieldset className="tu-card">
          <div className="tu-card-head">
            <legend className="tu-legend">
              Daftar pegawai
              <span className="tu-badge-count">{pegawai.length}</span>
            </legend>
          </div>
          {pegawai.length === 0 && <p className="tu-help" style={{ marginBottom: 0 }}>Belum ada pegawai. Data tersimpan di perangkat ini.</p>}
          {pegawai.length > 0 && (
            <>
              <ul className="tu-list">
                {pegawai.map((p) => (
                  <li key={p.id}>
                    <span className="tu-list-meta"><b>{p.nama}</b><small>{p.jabatan || '-'} · {LABEL[p.jenis]}</small></span>
                    <button type="button" className="tu-btn-danger" onClick={() => hapus(p.id)} aria-label={`Hapus ${p.nama}`}>Hapus</button>
                  </li>
                ))}
              </ul>
              <div style={{ marginTop: 14 }}>
                <button className="tu-btn-primary" onClick={hitung} disabled={loading}>{loading ? 'Menghitung…' : 'Hitung gaji sebulan'}</button>
              </div>
            </>
          )}
        </fieldset>
      </div>

      <div className="tu-sticky">
        {hasil ? (
          <Nota judul="Gaji pegawai sebulan" kicker="Rekap Penggajian">
            {hasil.pegawai.map((p, i) => <Baris key={i} k={`${p.nama} (${p.jenis.toLowerCase()})`} v={rp(p.gajiBulanan)} kecil />)}
            <hr />
            <Baris k="Total gaji" v={rp(hasil.totalBulanan)} tebal />
            <div className="tu-nota-actions">
              <button className="tu-btn-secondary" onClick={() => pakaiGaji(hasil.totalBulanan)}>Pakai total ini di simulasi bulanan</button>
            </div>
          </Nota>
        ) : (
          <NotaKosong>Tambahkan pegawai, lalu tekan <b>Hitung gaji sebulan</b>. Totalnya bisa dimasukkan otomatis ke simulasi untung rugi.</NotaKosong>
        )}
      </div>
    </div>
  );
}
