'use client';
import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { TemanUMKMLokal } from '@temanumkm/capacitor-local-backend';

export const rp = (n) => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
export const angka = (v) => (v === '' || v == null ? 0 : Number(v));

export async function kirim(path, body) {
  if (Capacitor.isNativePlatform()) {
    return TemanUMKMLokal.request({ path, body: JSON.stringify(body) });
  }

  const res = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.pesan || 'Backend tidak terjangkau. Pastikan backend berjalan.');
  if (data.hppPerPorsi === undefined && data.pendapatan === undefined && data.totalBulanan === undefined && data.totalMasuk === undefined) {
    throw new Error('Respons backend tidak dikenali. Pastikan versi backend sesuai dengan aplikasi.');
  }
  return data;
}

/** State yang otomatis tersimpan di perangkat (localStorage), jadi data tiap pengguna tidak tercampur di server. */
export function useLokal(kunci, awal) {
  const [nilai, setNilai] = useState(awal);
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    try {
      const s = localStorage.getItem('tu_' + kunci);
      if (s) setNilai(JSON.parse(s));
    } catch {}
    setSiap(true);
  }, [kunci]);
  useEffect(() => {
    if (siap) try { localStorage.setItem('tu_' + kunci, JSON.stringify(nilai)); } catch {}
  }, [kunci, nilai, siap]);
  return [nilai, setNilai];
}

/** Web meminta file .xlsx ke backend; APK membuatnya lokal lalu membagikannya. */
export async function eksporExcel(payload) {
  if (Capacitor.isNativePlatform()) {
    const { base64 } = await TemanUMKMLokal.exportXlsx({ payload: JSON.stringify(payload) });
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const f = await Filesystem.writeFile({ path: 'TemanUMKM.xlsx', data: base64, directory: Directory.Cache });
    await Share.share({ title: 'TemanUMKM.xlsx', url: f.uri });
  } else {
    const res = await fetch('/api/export/xlsx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Gagal membuat file Excel. Pastikan backend berjalan.');
    const blob = await res.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'TemanUMKM.xlsx';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
}
