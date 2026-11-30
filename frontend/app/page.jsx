'use client';
import { useEffect, useState } from 'react';
import { angka, kirim, rp, useLokal } from './lib';
import { Baris, Isian, Nota, NotaKosong } from './ui';
import Kas from './Kas';
import Pegawai from './Pegawai';
import Simpanan from './Simpanan';

const baris = {
  bahan: { nama: '', hargaBeli: '', jumlahBeli: '', jumlahPakai: '' },
  tenaga: { nama: '', jam: '', tarifPerJam: '' },
  overhead: { nama: '', nominal: '' },
};

const contoh = {
  namaProduk: 'Brownies kukus',
  jumlahPorsi: '20',
  bahan: [
    { nama: 'Tepung terigu (gram)', hargaBeli: '13000', jumlahBeli: '1000', jumlahPakai: '300' },
    { nama: 'Cokelat batang (gram)', hargaBeli: '48000', jumlahBeli: '500', jumlahPakai: '250' },
    { nama: 'Telur (butir)', hargaBeli: '28000', jumlahBeli: '16', jumlahPakai: '5' },
  ],
  tenaga: [{ nama: 'Bikin dan kukus', jam: '2', tarifPerJam: '10000' }],
  overhead: [
    { nama: 'Gas', nominal: '6000' },
    { nama: 'Kotak kemasan', nominal: '20000' },
  ],
  jenis: 'MARGIN',
  nilai: '40',
};

const bagian = {
  hpp: { label: 'Hitung HPP', judul: 'Ketahui modal setiap produk', deskripsi: 'Rinci bahan, tenaga, dan biaya produksi untuk menentukan harga jual yang sehat.', ikon: 'hpp' },
  sim: { label: 'Simulasi bulanan', judul: 'Lihat gambaran usaha sebulan', deskripsi: 'Perkirakan omzet, biaya, keuntungan bersih, dan jumlah penjualan untuk balik modal.', ikon: 'sim' },
  kas: { label: 'Buku kas', judul: 'Pantau uang masuk dan keluar', deskripsi: 'Catat transaksi harian dan lihat saldo berjalan dalam satu ringkasan.', ikon: 'kas' },
  pegawai: { label: 'Pegawai', judul: 'Kelola biaya tenaga kerja', deskripsi: 'Hitung kebutuhan gaji bulanan untuk pegawai tetap, harian, dan paruh waktu.', ikon: 'pegawai' },
  simpanan: { label: 'Simpanan', judul: 'Semua catatan usahamu', deskripsi: 'Buka produk tersimpan, tinjau perhitungan sebelumnya, atau ekspor data ke Excel.', ikon: 'simpanan' },
};

function Ikon({ nama, className = '' }) {
  const umum = { width: 19, height: 19, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, className };
  if (nama === 'hpp') return <svg {...umum}><rect x="5" y="3" width="14" height="18" rx="2.5" /><path d="M8 7h8M8 11h2m4 0h2M8 15h2m4 0h2M8 18h8" /></svg>;
  if (nama === 'sim') return <svg {...umum}><path d="M4 19V5m0 14h17" /><path d="M8 15v-4m5 4V8m5 7V5" /><path d="m7 8 5-3 4 1 4-3" /></svg>;
  if (nama === 'kas') return <svg {...umum}><path d="M7 3h10l3 3v15H4V6l3-3Z" /><path d="M8 3v5h8V3M8 13h8m-8 4h5" /></svg>;
  if (nama === 'pegawai') return <svg {...umum}><circle cx="9" cy="8" r="3.5" /><path d="M3 20v-1.5A5.5 5.5 0 0 1 8.5 13h1A5.5 5.5 0 0 1 15 18.5V20m1-12a3.5 3.5 0 0 1 0 6.7m2 1.1a5 5 0 0 1 3 4.2V20" /></svg>;
  return <svg {...umum}><path d="M6 4.5h12a2 2 0 0 1 2 2v13l-4-2-4 2-4-2-4 2v-13a2 2 0 0 1 2-2Z" /><path d="M8 9h8m-8 4h5" /></svg>;
}

function PengaturanServer() {
  const [alamat, setAlamat] = useState('');
  const [tersimpan, setTersimpan] = useState(false);
  useEffect(() => { try { setAlamat(localStorage.getItem('apiUrl') || ''); } catch {} }, []);
  function simpan(e) {
    e.preventDefault();
    try { localStorage.setItem('apiUrl', alamat.trim()); setTersimpan(true); } catch {}
  }
  return (
    <details className="tu-server">
      <summary>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <rect x="2" y="3" width="20" height="7" rx="2" />
          <rect x="2" y="14" width="20" height="7" rx="2" />
          <path d="M6 6.5h.01M6 17.5h.01" />
        </svg>
        <span>Alamat server (untuk aplikasi HP)</span>
      </summary>
      <form onSubmit={simpan}>
        <Isian label="Contoh: http://192.168.1.10:8080" value={alamat} onChange={(e) => { setAlamat(e.target.value); setTersimpan(false); }} placeholder="http://IP-LAPTOP:8080" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="tu-btn-dashed">Simpan</button>
          {tersimpan && <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--profit)' }}>Tersimpan.</span>}
        </div>
      </form>
    </details>
  );
}

function Daftar({ judul, bantuan, kunci, colsClass, form, ubah, tambah, hapus, kolom }) {
  return (
    <fieldset className="tu-card">
      <div className="tu-card-head">
        <legend className="tu-legend">
          {judul}
          <span className="tu-badge-count">{form[kunci].length}</span>
        </legend>
      </div>
      <p className="tu-help">{bantuan}</p>
      {form[kunci].map((r, i) => (
        <div className={`tu-item-row ${colsClass}`} key={i}>
          {kolom.map(([f, label, tipe]) => (
            <Isian
              key={f}
              label={label}
              type={tipe}
              inputMode={tipe === 'number' ? 'decimal' : undefined}
              min={tipe === 'number' ? 0 : undefined}
              value={r[f]}
              onChange={(e) => ubah(kunci, i, f, e.target.value)}
            />
          ))}
          <button type="button" className="tu-btn-danger" onClick={() => hapus(kunci, i)} aria-label={`Hapus baris ${i + 1} dari ${judul}`}>
            Hapus
          </button>
        </div>
      ))}
      <button type="button" className="tu-btn-dashed" onClick={() => tambah(kunci)}>
        + Tambah {judul.toLowerCase()}
      </button>
    </fieldset>
  );
}

export default function Home() {
  const [tab, setTab] = useState('hpp');
  const [form, setForm] = useState(contoh);
  const [hasil, setHasil] = useState(null);
  const [sim, setSim] = useState({ hppPerPorsi: '', hargaJual: '', terjualPerBulan: '300', biayaTetapBulanan: '500000', gajiPegawai: '' });
  const [hasilSim, setHasilSim] = useState(null);
  const [produk, setProduk] = useLokal('produk', []);
  const [riwayat, setRiwayat] = useLokal('riwayat', []);
  const [pegawai, setPegawai] = useLokal('pegawai', []);
  const [kas, setKas] = useLokal('kas', []);
  const [tersimpan, setTersimpan] = useState(false);
  const [galat, setGalat] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const ubah = (k, i, f, v) => setForm((s) => ({ ...s, [k]: s[k].map((r, x) => (x === i ? { ...r, [f]: v } : r)) }));
  const tambah = (k) => setForm((s) => ({ ...s, [k]: [...s[k], { ...baris[k] }] }));
  const hapus = (k, i) => setForm((s) => ({ ...s, [k]: s[k].filter((_, x) => x !== i) }));

  async function hitung(e) {
    e.preventDefault();
    setGalat('');
    setLoading(true);
    try {
      const num = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, k === 'nama' || k === 'satuan' ? v : angka(v)]));
      const data = await kirim('hpp', {
        namaProduk: form.namaProduk,
        jumlahPorsi: angka(form.jumlahPorsi),
        bahan: form.bahan.map(num),
        tenaga: form.tenaga.map(num),
        overhead: form.overhead.map(num),
        strategi: { jenis: form.jenis, nilai: angka(form.nilai) },
      });
      setHasil(data);
      setTersimpan(false);
      setRiwayat((r) => [{ id: Date.now(), waktu: new Date().toLocaleString('id-ID'), namaProduk: data.namaProduk, hppPerPorsi: data.hppPerPorsi, hargaJual: data.hargaJualBulat }, ...r].slice(0, 50));
    } catch (err) {
      setGalat(err.message);
      setHasil(null);
    } finally {
      setLoading(false);
    }
  }

  async function simulasikan(e) {
    e.preventDefault();
    setGalat('');
    setLoading(true);
    try {
      setHasilSim(
        await kirim('simulasi', {
          hppPerPorsi: angka(sim.hppPerPorsi),
          hargaJual: angka(sim.hargaJual),
          terjualPerBulan: Math.round(angka(sim.terjualPerBulan)),
          biayaTetapBulanan: angka(sim.biayaTetapBulanan) + angka(sim.gajiPegawai),
        })
      );
    } catch (err) {
      setGalat(err.message);
      setHasilSim(null);
    } finally {
      setLoading(false);
    }
  }

  function simpanProduk() {
    setProduk((l) => [{ id: Date.now(), nama: hasil.namaProduk, form, hasil }, ...l.filter((p) => p.nama !== hasil.namaProduk)]);
    setTersimpan(true);
  }

  function bukaProduk(p) {
    setForm(p.form);
    setHasil(p.hasil);
    setTersimpan(true);
    setGalat('');
    setTab('hpp');
  }

  function pakaiGaji(total) {
    setSim((s) => ({ ...s, gajiPegawai: String(Math.round(total)) }));
    setHasilSim(null);
    setGalat('');
    setTab('sim');
  }

  function keSimulasi() {
    setSim((s) => ({ ...s, hppPerPorsi: String(Math.round(hasil.hppPerPorsi)), hargaJual: String(hasil.hargaJualBulat) }));
    setHasilSim(null);
    setGalat('');
    setTab('sim');
  }

  return (
    <div>
      <header className="tu-topbar">
        <div className="tu-topbar-inner">
          <div className="tu-brand-row">
            <span className="tu-brand-mark" aria-hidden="true">TU</span>
            <div>
              <p className="tu-eyebrow">Ruang kendali usaha</p>
              <h1 className="tu-title">TemanUMKM</h1>
              <p className="tu-subtitle">Hitung dengan tenang. Jalankan usaha dengan lebih yakin.</p>
            </div>
          </div>
          <p className="tu-topbar-note">Alat bantu praktis untuk keputusan usaha sehari-hari</p>
        </div>
      </header>

      <div className="tu-nav-wrap">
        <nav className="tu-nav" aria-label="Menu">
          {Object.entries(bagian).map(([key, item]) => (
            <button key={key} type="button" className={`tu-nav-btn${tab === key ? ' aktif' : ''}`} aria-current={tab === key ? 'page' : undefined} onClick={() => { setTab(key); setGalat(''); }}><Ikon nama={item.ikon} className="tu-nav-icon" /><span>{item.label}</span></button>
          ))}
        </nav>
      </div>

      <main className="tu-main">
        <div className="tu-section-head" aria-live="polite">
          <div>
            <p className="tu-eyebrow">TemanUMKM <span aria-hidden="true">/</span> {bagian[tab].label}</p>
            <h2>{bagian[tab].judul}</h2>
            <p>{bagian[tab].deskripsi}</p>
          </div>
          <span className="tu-local-pill"><Ikon nama="simpanan" className="tu-local-icon" />Catatan disimpan di perangkat ini</span>
        </div>
        {galat && <p className="tu-alert" role="alert">{galat}</p>}

        {tab === 'hpp' ? (
          <div className="tu-grid-two">
            <form className="tu-stack" onSubmit={hitung}>
              <fieldset className="tu-card">
                <div className="tu-card-head">
                  <legend className="tu-legend">Informasi produk</legend>
                </div>
                <p className="tu-help">Tentukan nama dagangan dan jumlah porsi yang dihasilkan dalam sekali produksi.</p>
                <div className="tu-fields-2">
                  <Isian label="Nama produk" value={form.namaProduk} onChange={(e) => set('namaProduk', e.target.value)} />
                  <Isian label="Jadi berapa porsi per sekali produksi?" type="number" inputMode="numeric" min="1" value={form.jumlahPorsi} onChange={(e) => set('jumlahPorsi', e.target.value)} />
                </div>
              </fieldset>

              <Daftar judul="Bahan" bantuan="Isi harga dan jumlah beli di kemasan, lalu berapa yang terpakai. Biaya terpakai dihitung otomatis." kunci="bahan" colsClass="cols-4" form={form} ubah={ubah} tambah={tambah} hapus={hapus}
                kolom={[['nama', 'Nama bahan', 'text'], ['hargaBeli', 'Harga beli (Rp)', 'number'], ['jumlahBeli', 'Isi kemasan', 'number'], ['jumlahPakai', 'Terpakai', 'number']]} />
              <Daftar judul="Tenaga" bantuan="Gaji sendiri juga dihitung, supaya kerjamu tidak gratis." kunci="tenaga" colsClass="cols-3" form={form} ubah={ubah} tambah={tambah} hapus={hapus}
                kolom={[['nama', 'Pekerjaan', 'text'], ['jam', 'Jam', 'number'], ['tarifPerJam', 'Upah per jam (Rp)', 'number']]} />
              <Daftar judul="Biaya lain" bantuan="Gas, listrik, kemasan, ongkos antar untuk satu kali produksi." kunci="overhead" colsClass="cols-2" form={form} ubah={ubah} tambah={tambah} hapus={hapus}
                kolom={[['nama', 'Nama biaya', 'text'], ['nominal', 'Nominal (Rp)', 'number']]} />

              <fieldset className="tu-card">
                <div className="tu-card-head">
                  <legend className="tu-legend">Cara menentukan harga jual</legend>
                </div>
                <div className="tu-fields-2" style={{ marginTop: 10 }}>
                  <label className="tu-field">
                    <span>Hitung untung dengan</span>
                    <select value={form.jenis} onChange={(e) => set('jenis', e.target.value)}>
                      <option value="MARGIN">Persen dari harga jual</option>
                      <option value="MARKUP">Rupiah tetap per porsi</option>
                    </select>
                  </label>
                  <Isian label={form.jenis === 'MARGIN' ? 'Untung (%)' : 'Untung per porsi (Rp)'} type="number" inputMode="decimal" min="0" value={form.nilai} onChange={(e) => set('nilai', e.target.value)} />
                </div>
              </fieldset>

              <button className="tu-btn-primary" disabled={loading}>{loading ? 'Menghitung…' : 'Hitung modal dan harga jual'}</button>
            </form>

            <div className="tu-sticky">
              {hasil ? (
                <Nota judul={hasil.namaProduk} kicker="Nota Modal & Harga Jual">
                  {hasil.rincian.map((r, i) => <Baris key={i} k={`${r.nama} (${r.jenis.toLowerCase()})`} v={rp(r.biaya)} kecil />)}
                  <hr />
                  <Baris k="Total sekali produksi" v={rp(hasil.totalBiaya)} />
                  <Baris k="Modal per porsi (HPP)" v={rp(hasil.hppPerPorsi)} tebal />
                  <hr />
                  <Baris k={hasil.strategi} v={rp(hasil.hargaJual)} kecil />
                  <Baris k="Harga jual, dibulatkan" v={rp(hasil.hargaJualBulat)} tebal />
                  <Baris k="Untung per porsi" v={rp(hasil.labaPerPorsi)} />
                  <Baris k="Untung dari harga jual" v={hasil.marginAktual.toFixed(1) + '%'} kecil />
                  <div className="tu-nota-actions">
                    <button className="tu-btn-secondary" onClick={keSimulasi}>Pakai angka ini untuk simulasi bulanan</button>
                    <button className="tu-btn-secondary" onClick={simpanProduk} disabled={tersimpan}>{tersimpan ? 'Produk tersimpan' : 'Simpan produk ini'}</button>
                  </div>
                </Nota>
              ) : (
                <NotaKosong>Isi data di sebelah, lalu tekan <b>Hitung</b>. Hasilnya muncul di sini seperti nota.</NotaKosong>
              )}
            </div>
          </div>
        ) : tab === 'sim' ? (
          <div className="tu-grid-two">
            <form className="tu-stack" onSubmit={simulasikan}>
              <fieldset className="tu-card">
                <div className="tu-card-head">
                  <legend className="tu-legend">Angka usahamu</legend>
                </div>
                <p className="tu-help">Perkirakan omzet, modal produksi, biaya tetap, dan titik balik modal selama satu bulan.</p>
                <div className="tu-fields-2">
                  <Isian label="Modal per porsi (Rp)" type="number" inputMode="decimal" min="0" value={sim.hppPerPorsi} onChange={(e) => setSim({ ...sim, hppPerPorsi: e.target.value })} />
                  <Isian label="Harga jual per porsi (Rp)" type="number" inputMode="decimal" min="0" value={sim.hargaJual} onChange={(e) => setSim({ ...sim, hargaJual: e.target.value })} />
                  <Isian label="Porsi terjual sebulan" type="number" inputMode="numeric" min="0" value={sim.terjualPerBulan} onChange={(e) => setSim({ ...sim, terjualPerBulan: e.target.value })} />
                  <Isian label="Biaya tetap sebulan (sewa, listrik, dll, Rp)" type="number" inputMode="decimal" min="0" value={sim.biayaTetapBulanan} onChange={(e) => setSim({ ...sim, biayaTetapBulanan: e.target.value })} />
                  <div style={{ gridColumn: '1 / -1' }}>
                    <Isian label="Gaji pegawai sebulan (Rp)" type="number" inputMode="decimal" min="0" value={sim.gajiPegawai} onChange={(e) => setSim({ ...sim, gajiPegawai: e.target.value })} placeholder="isi dari tab Pegawai" />
                  </div>
                </div>
              </fieldset>
              <button className="tu-btn-primary" disabled={loading}>{loading ? 'Menghitung…' : 'Simulasikan sebulan'}</button>
            </form>

            <div className="tu-sticky">
              {hasilSim ? (
                <Nota judul="Rekap sebulan" kicker="Simulasi Usaha" stempel={hasilSim.status}>
                  <Baris k="Uang masuk" v={rp(hasilSim.pendapatan)} />
                  <Baris k="Modal produksi" v={rp(hasilSim.modalProduksi)} />
                  <Baris k="Untung sebelum biaya tetap" v={rp(hasilSim.labaKotor)} />
                  <Baris k="Biaya tetap" v={rp(hasilSim.biayaTetap)} />
                  <hr />
                  <Baris k="Untung bersih" v={rp(hasilSim.labaBersih)} tebal />
                  <Baris
                    k="Balik modal mulai"
                    v={hasilSim.titikImpasPorsi == null ? 'tidak tercapai' : `porsi ke-${hasilSim.titikImpasPorsi.toLocaleString('id-ID')}`}
                    kecil
                  />
                  {hasilSim.titikImpasPorsi == null && <p className="tu-nota-warn">Harga jual belum di atas modal per porsi, jadi makin banyak terjual makin rugi. Naikkan harga atau turunkan modal.</p>}
                </Nota>
              ) : (
                <NotaKosong>Masukkan angka usaha, lalu tekan <b>Simulasikan</b>. Bisa juga dimulai dari tab hitung modal.</NotaKosong>
              )}
            </div>
          </div>
        ) : tab === 'kas' ? (
          <Kas kas={kas} setKas={setKas} />
        ) : tab === 'pegawai' ? (
          <Pegawai pegawai={pegawai} setPegawai={setPegawai} pakaiGaji={pakaiGaji} />
        ) : (
          <Simpanan produk={produk} setProduk={setProduk} riwayat={riwayat} setRiwayat={setRiwayat} pegawai={pegawai} kas={kas} buka={bukaProduk} />
        )}

        <PengaturanServer />

        <footer className="tu-footer">Mendukung SDG 8: pekerjaan layak dan pertumbuhan ekonomi. Harga yang sehat membuat usaha kecil bertahan.</footer>
      </main>
    </div>
  );
}
