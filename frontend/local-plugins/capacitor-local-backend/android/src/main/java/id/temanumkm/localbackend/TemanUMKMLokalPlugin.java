package id.temanumkm.localbackend;

import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.ParsePosition;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

@CapacitorPlugin(name = "TemanUMKMLokal")
public class TemanUMKMLokalPlugin extends Plugin {
    @PluginMethod
    public void request(PluginCall call) {
        getBridge().execute(() -> {
            try {
                String path = call.getString("path");
                Object body = new JSONTokener(call.getString("body", "{}")).nextValue();
                JSONObject result = switch (path == null ? "" : path) {
                    case "hpp" -> hitungHpp(requireObject(body));
                    case "simulasi" -> simulasi(requireObject(body));
                    case "pegawai/hitung" -> hitungPegawai(requireArray(body));
                    case "kas/rekap" -> rekapKas(requireObject(body));
                    default -> throw new IllegalArgumentException("Fitur lokal tidak dikenali.");
                };
                call.resolve(JSObject.fromJSONObject(result));
            } catch (IllegalArgumentException ex) {
                call.reject(ex.getMessage());
            } catch (JSONException ex) {
                call.reject("Data permintaan tidak valid.", ex);
            }
        });
    }

    @PluginMethod
    public void exportXlsx(PluginCall call) {
        getBridge().execute(() -> {
            try {
                Object parsed = new JSONTokener(call.getString("payload", "{}")).nextValue();
                if (!(parsed instanceof JSONObject)) throw new IllegalArgumentException("Data ekspor tidak valid.");
                byte[] workbook = buatWorkbook((JSONObject) parsed);
                JSObject result = new JSObject().put("base64", Base64.encodeToString(workbook, Base64.NO_WRAP));
                call.resolve(result);
            } catch (IllegalArgumentException ex) {
                call.reject(ex.getMessage());
            } catch (JSONException ex) {
                call.reject("Data ekspor tidak valid.", ex);
            } catch (IOException ex) {
                call.reject("Gagal membuat file Excel di perangkat.", ex);
            }
        });
    }

    private JSONObject hitungHpp(JSONObject req) throws JSONException {
        int porsi = req.optInt("jumlahPorsi", 0);
        if (porsi <= 0) throw new IllegalArgumentException("Jumlah porsi per batch harus lebih dari 0.");
        String namaProduk = teks(req, "namaProduk", "").trim();
        if (namaProduk.isEmpty()) namaProduk = "Produk";

        double total = 0;
        JSONArray rincian = new JSONArray();
        JSONArray bahan = req.optJSONArray("bahan");
        if (bahan != null) {
            for (int i = 0; i < bahan.length(); i++) {
                JSONObject item = bahan.optJSONObject(i);
                if (item == null) throw new IllegalArgumentException("Data bahan tidak valid.");
                String nama = namaBiaya(item);
                double harga = angka(item, "hargaBeli");
                double jumlahBeli = angka(item, "jumlahBeli");
                double jumlahPakai = angka(item, "jumlahPakai");
                tidakNegatif(harga, "Harga beli");
                tidakNegatif(jumlahPakai, "Jumlah pakai");
                if (jumlahBeli <= 0) throw new IllegalArgumentException("Jumlah beli '" + nama + "' harus lebih dari 0.");
                double biaya = harga / jumlahBeli * jumlahPakai;
                total += biaya;
                rincian.put(new JSObject().put("nama", nama).put("jenis", "Bahan").put("biaya", biaya));
            }
        }

        JSONArray tenaga = req.optJSONArray("tenaga");
        if (tenaga != null) {
            for (int i = 0; i < tenaga.length(); i++) {
                JSONObject item = tenaga.optJSONObject(i);
                if (item == null) throw new IllegalArgumentException("Data tenaga tidak valid.");
                double jam = angka(item, "jam");
                double tarif = angka(item, "tarifPerJam");
                tidakNegatif(jam, "Jam kerja");
                tidakNegatif(tarif, "Tarif per jam");
                double biaya = jam * tarif;
                total += biaya;
                rincian.put(new JSObject().put("nama", namaBiaya(item)).put("jenis", "Tenaga").put("biaya", biaya));
            }
        }

        JSONArray overhead = req.optJSONArray("overhead");
        if (overhead != null) {
            for (int i = 0; i < overhead.length(); i++) {
                JSONObject item = overhead.optJSONObject(i);
                if (item == null) throw new IllegalArgumentException("Data biaya tidak valid.");
                double biaya = angka(item, "nominal");
                tidakNegatif(biaya, "Nominal biaya");
                total += biaya;
                rincian.put(new JSObject().put("nama", namaBiaya(item)).put("jenis", "Lain-lain").put("biaya", biaya));
            }
        }

        double hpp = total / porsi;
        if (hpp <= 0) throw new IllegalArgumentException("Isi minimal satu biaya dengan nominal lebih dari 0.");
        JSONObject strategiReq = req.optJSONObject("strategi");
        String jenis = strategiReq == null ? "MARGIN" : teks(strategiReq, "jenis", "MARGIN");
        double nilai = strategiReq == null ? 30 : angka(strategiReq, "nilai");
        double harga;
        String strategi;
        if ("MARKUP".equals(jenis)) {
            tidakNegatif(nilai, "Untung per porsi");
            harga = hpp + nilai;
            strategi = "Untung tetap Rp" + Math.round(nilai) + " per porsi";
        } else {
            if (nilai < 0 || nilai >= 100) throw new IllegalArgumentException("Margin harus antara 0 dan 99%.");
            harga = hpp / (1 - nilai / 100);
            strategi = "Margin " + nilai + "% dari harga jual";
        }
        double bulat = Math.ceil(harga / 500) * 500;
        return new JSObject()
            .put("namaProduk", namaProduk)
            .put("totalBiaya", total)
            .put("hppPerPorsi", hpp)
            .put("strategi", strategi)
            .put("hargaJual", harga)
            .put("hargaJualBulat", bulat)
            .put("labaPerPorsi", bulat - hpp)
            .put("marginAktual", (bulat - hpp) / bulat * 100)
            .put("rincian", rincian);
    }

    private JSONObject simulasi(JSONObject req) {
        double hpp = angka(req, "hppPerPorsi");
        double harga = angka(req, "hargaJual");
        double terjual = angka(req, "terjualPerBulan");
        double biayaTetap = angka(req, "biayaTetapBulanan");
        if (hpp < 0 || harga < 0 || terjual < 0 || biayaTetap < 0)
            throw new IllegalArgumentException("Semua angka simulasi harus 0 atau lebih.");
        double pendapatan = harga * terjual;
        double modal = hpp * terjual;
        double labaKotor = pendapatan - modal;
        double labaBersih = labaKotor - biayaTetap;
        double untungPerPorsi = harga - hpp;
        Integer impas = untungPerPorsi > 0 ? (int) Math.ceil(biayaTetap / untungPerPorsi) : null;
        String status = labaBersih > 0 ? "UNTUNG" : labaBersih == 0 ? "IMPAS" : "RUGI";
        JSObject result = new JSObject()
            .put("pendapatan", pendapatan)
            .put("modalProduksi", modal)
            .put("labaKotor", labaKotor)
            .put("biayaTetap", biayaTetap)
            .put("labaBersih", labaBersih)
            .put("status", status);
        if (impas == null) result.put("titikImpasPorsi", JSONObject.NULL);
        else result.put("titikImpasPorsi", impas);
        return result;
    }

    private JSONObject hitungPegawai(JSONArray daftar) throws JSONException {
        JSONArray hasil = new JSONArray();
        double total = 0;
        for (int i = 0; i < daftar.length(); i++) {
            JSONObject pegawai = daftar.optJSONObject(i);
            if (pegawai == null) throw new IllegalArgumentException("Data pegawai tidak valid.");
            String nama = teks(pegawai, "nama", "").trim();
            if (nama.isEmpty()) throw new IllegalArgumentException("Nama pegawai wajib diisi.");
            String jabatan = teks(pegawai, "jabatan", "").trim();
            if (jabatan.isEmpty()) jabatan = "-";
            String jenis = teks(pegawai, "jenis", "TETAP");
            double gaji;
            String label;
            switch (jenis) {
                case "HARIAN" -> {
                    double upah = angka(pegawai, "upahHarian");
                    int hari = pegawai.optInt("hariKerja", 0);
                    tidakNegatif(upah, "Upah harian");
                    if (hari < 0 || hari > 31) throw new IllegalArgumentException("Hari kerja harus 0 sampai 31.");
                    gaji = upah * hari;
                    label = "Harian";
                }
                case "PARUH_WAKTU" -> {
                    double tarif = angka(pegawai, "tarifJam");
                    double jam = angka(pegawai, "jamPerMinggu");
                    tidakNegatif(tarif, "Tarif per jam");
                    tidakNegatif(jam, "Jam per minggu");
                    gaji = tarif * jam * 4.33;
                    label = "Paruh waktu";
                }
                default -> {
                    double pokok = angka(pegawai, "gajiPokok");
                    double tunjangan = angka(pegawai, "tunjangan");
                    tidakNegatif(pokok, "Gaji pokok");
                    tidakNegatif(tunjangan, "Tunjangan");
                    gaji = pokok + tunjangan;
                    label = "Tetap";
                }
            }
            total += gaji;
            hasil.put(new JSObject()
                .put("nama", nama)
                .put("jabatan", jabatan)
                .put("jenis", label)
                .put("gajiBulanan", gaji));
        }
        return new JSObject().put("pegawai", hasil).put("totalBulanan", total);
    }

    private JSONObject rekapKas(JSONObject req) throws JSONException {
        String bulan = teks(req, "bulan", "");
        if (!bulan.matches("\\d{4}-(0[1-9]|1[0-2])")) throw new IllegalArgumentException("Format bulan salah.");
        TreeMap<String, double[]> perHari = new TreeMap<>();
        Map<String, Double> perKategori = new HashMap<>();
        double totalMasuk = 0;
        double totalKeluar = 0;
        int jumlah = 0;
        JSONArray transaksi = req.optJSONArray("transaksi");
        if (transaksi != null) {
            for (int i = 0; i < transaksi.length(); i++) {
                JSONObject item = transaksi.optJSONObject(i);
                if (item == null) throw new IllegalArgumentException("Data transaksi tidak valid.");
                String tanggal = teks(item, "tanggal", "");
                if (!tanggal.startsWith(bulan)) continue;
                if (!tanggalValid(tanggal)) throw new IllegalArgumentException("Format tanggal salah.");
                double nominal = angka(item, "jumlah");
                if (nominal <= 0) throw new IllegalArgumentException("Jumlah uang harus lebih dari 0.");
                String jenis = teks(item, "jenis", "MASUK");
                String kategori = teks(item, "kategori", "Lainnya").trim();
                if (kategori.isEmpty()) kategori = "Lainnya";
                double[] harian = perHari.get(tanggal);
                if (harian == null) {
                    harian = new double[2];
                    perHari.put(tanggal, harian);
                }
                if ("KELUAR".equals(jenis)) {
                    totalKeluar += nominal;
                    harian[1] += nominal;
                    Double sebelumnya = perKategori.get(kategori);
                    perKategori.put(kategori, (sebelumnya == null ? 0 : sebelumnya) + nominal);
                } else {
                    totalMasuk += nominal;
                    harian[0] += nominal;
                }
                jumlah++;
            }
        }
        JSONArray harian = new JSONArray();
        double berjalan = 0;
        for (Map.Entry<String, double[]> entry : perHari.entrySet()) {
            berjalan += entry.getValue()[0] - entry.getValue()[1];
            harian.put(new JSObject()
                .put("tanggal", entry.getKey())
                .put("masuk", entry.getValue()[0])
                .put("keluar", entry.getValue()[1])
                .put("saldo", berjalan));
        }
        List<Map.Entry<String, Double>> kategoriList = new ArrayList<>(perKategori.entrySet());
        Collections.sort(kategoriList, (a, b) -> {
            int jumlahBanding = Double.compare(b.getValue(), a.getValue());
            return jumlahBanding != 0 ? jumlahBanding : a.getKey().compareTo(b.getKey());
        });
        JSONArray kategori = new JSONArray();
        for (Map.Entry<String, Double> entry : kategoriList)
            kategori.put(new JSObject().put("kategori", entry.getKey()).put("total", entry.getValue()));
        return new JSObject()
            .put("bulan", bulan)
            .put("jumlahTransaksi", jumlah)
            .put("totalMasuk", totalMasuk)
            .put("totalKeluar", totalKeluar)
            .put("saldo", totalMasuk - totalKeluar)
            .put("harian", harian)
            .put("pengeluaranPerKategori", kategori);
    }

    private byte[] buatWorkbook(JSONObject data) throws JSONException, IOException {
        List<List<List<Object>>> sheets = new ArrayList<>();
        sheets.add(rowsProduk(data.optJSONArray("produk")));
        sheets.add(rowsRincian(data.optJSONArray("produk")));
        sheets.add(rowsPegawai(data.optJSONArray("pegawai")));
        sheets.add(rowsRiwayat(data.optJSONArray("riwayat")));
        sheets.add(rowsKas(data.optJSONArray("kas")));
        return tulisWorkbook(sheets);
    }

    private List<List<Object>> rowsProduk(JSONArray produk) throws JSONException {
        List<List<Object>> rows = new ArrayList<>();
        rows.add(row("Produk", "Total biaya", "HPP per porsi", "Cara untung", "Harga jual", "Laba per porsi", "Margin %"));
        if (produk != null) for (int i = 0; i < produk.length(); i++) {
            JSONObject item = produk.optJSONObject(i);
            if (item != null) rows.add(row(teks(item, "namaProduk", ""), angka(item, "totalBiaya"), angka(item, "hppPerPorsi"),
                teks(item, "strategi", ""), angka(item, "hargaJualBulat"), angka(item, "labaPerPorsi"), angka(item, "marginAktual")));
        }
        return rows;
    }

    private List<List<Object>> rowsRincian(JSONArray produk) throws JSONException {
        List<List<Object>> rows = new ArrayList<>();
        rows.add(row("Produk", "Komponen", "Jenis", "Biaya"));
        if (produk != null) for (int i = 0; i < produk.length(); i++) {
            JSONObject item = produk.optJSONObject(i);
            if (item == null) continue;
            JSONArray rincian = item.optJSONArray("rincian");
            if (rincian == null) continue;
            for (int j = 0; j < rincian.length(); j++) {
                JSONObject bagian = rincian.optJSONObject(j);
                if (bagian != null) rows.add(row(teks(item, "namaProduk", ""), teks(bagian, "nama", ""),
                    teks(bagian, "jenis", ""), angka(bagian, "biaya")));
            }
        }
        return rows;
    }

    private List<List<Object>> rowsPegawai(JSONArray pegawai) throws JSONException {
        JSONObject rekap = hitungPegawai(pegawai == null ? new JSONArray() : pegawai);
        JSONArray hasil = rekap.optJSONArray("pegawai");
        List<List<Object>> rows = new ArrayList<>();
        rows.add(row("Nama", "Jabatan", "Jenis", "Gaji per bulan"));
        if (hasil != null) for (int i = 0; i < hasil.length(); i++) {
            JSONObject item = hasil.optJSONObject(i);
            if (item != null) rows.add(row(teks(item, "nama", ""), teks(item, "jabatan", ""),
                teks(item, "jenis", ""), angka(item, "gajiBulanan")));
        }
        rows.add(row("TOTAL", "", "", angka(rekap, "totalBulanan")));
        return rows;
    }

    private List<List<Object>> rowsRiwayat(JSONArray riwayat) {
        List<List<Object>> rows = new ArrayList<>();
        rows.add(row("Waktu", "Produk", "HPP per porsi", "Harga jual"));
        if (riwayat != null) for (int i = 0; i < riwayat.length(); i++) {
            JSONObject item = riwayat.optJSONObject(i);
            if (item != null) rows.add(row(teks(item, "waktu", ""), teks(item, "namaProduk", ""),
                angka(item, "hppPerPorsi"), angka(item, "hargaJual")));
        }
        return rows;
    }

    private List<List<Object>> rowsKas(JSONArray transaksi) {
        List<JSONObject> ordered = new ArrayList<>();
        if (transaksi != null) for (int i = 0; i < transaksi.length(); i++) {
            JSONObject item = transaksi.optJSONObject(i);
            if (item != null) ordered.add(item);
        }
        Collections.sort(ordered, (a, b) -> teks(a, "tanggal", "").compareTo(teks(b, "tanggal", "")));
        List<List<Object>> rows = new ArrayList<>();
        rows.add(row("Tanggal", "Jenis", "Kategori", "Keterangan", "Jumlah"));
        for (JSONObject item : ordered) rows.add(row(teks(item, "tanggal", ""),
            "KELUAR".equals(teks(item, "jenis", "")) ? "Keluar" : "Masuk",
            teks(item, "kategori", ""), teks(item, "keterangan", ""), angka(item, "jumlah")));
        return rows;
    }

    private byte[] tulisWorkbook(List<List<List<Object>>> sheets) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes, StandardCharsets.UTF_8)) {
            entry(zip, "[Content_Types].xml", contentTypes(sheets.size()));
            entry(zip, "_rels/.rels", "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
                + "</Relationships>");
            entry(zip, "xl/workbook.xml", workbookXml());
            entry(zip, "xl/_rels/workbook.xml.rels", workbookRelationships(sheets.size()));
            entry(zip, "xl/styles.xml", stylesXml());
            for (int i = 0; i < sheets.size(); i++) entry(zip, "xl/worksheets/sheet" + (i + 1) + ".xml", sheetXml(sheets.get(i)));
        }
        return bytes.toByteArray();
    }

    private String contentTypes(int count) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
            .append("<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">")
            .append("<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>")
            .append("<Default Extension=\"xml\" ContentType=\"application/xml\"/>")
            .append("<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>")
            .append("<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>");
        for (int i = 1; i <= count; i++) xml.append("<Override PartName=\"/xl/worksheets/sheet").append(i)
            .append(".xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>");
        return xml.append("</Types>").toString();
    }

    private String workbookXml() {
        String[] names = {"Produk", "Rincian", "Pegawai", "Riwayat", "Kas"};
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
            .append("<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" ")
            .append("xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\"><sheets>");
        for (int i = 0; i < names.length; i++) xml.append("<sheet name=\"").append(names[i])
            .append("\" sheetId=\"").append(i + 1).append("\" r:id=\"rId").append(i + 1).append("\"/>");
        return xml.append("</sheets></workbook>").toString();
    }

    private String workbookRelationships(int count) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
            .append("<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">");
        for (int i = 1; i <= count; i++) xml.append("<Relationship Id=\"rId").append(i)
            .append("\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet")
            .append(i).append(".xml\"/>");
        return xml.append("<Relationship Id=\"rId").append(count + 1)
            .append("\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>")
            .append("</Relationships>").toString();
    }

    private String stylesXml() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
            + "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">"
            + "<numFmts count=\"1\"><numFmt numFmtId=\"164\" formatCode=\"#,##0.##\"/></numFmts>"
            + "<fonts count=\"2\"><font><sz val=\"11\"/><name val=\"Calibri\"/></font><font><b/><sz val=\"11\"/><name val=\"Calibri\"/></font></fonts>"
            + "<fills count=\"2\"><fill><patternFill patternType=\"none\"/></fill><fill><patternFill patternType=\"gray125\"/></fill></fills>"
            + "<borders count=\"1\"><border><left/><right/><top/><bottom/><diagonal/></border></borders>"
            + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
            + "<cellXfs count=\"3\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/>"
            + "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyFont=\"1\"/>"
            + "<xf numFmtId=\"164\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\" applyNumberFormat=\"1\"/></cellXfs>"
            + "<cellStyles count=\"1\"><cellStyle name=\"Normal\" xfId=\"0\" builtinId=\"0\"/></cellStyles></styleSheet>";
    }

    private String sheetXml(List<List<Object>> rows) {
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>")
            .append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\"><sheetData>");
        for (int rowIndex = 0; rowIndex < rows.size(); rowIndex++) {
            xml.append("<row r=\"").append(rowIndex + 1).append("\">");
            List<Object> row = rows.get(rowIndex);
            for (int col = 0; col < row.size(); col++) {
                Object value = row.get(col);
                xml.append("<c r=\"").append(columnName(col)).append(rowIndex + 1).append("\"");
                if (rowIndex == 0) xml.append(" s=\"1\"");
                if (value instanceof Number) {
                    if (rowIndex > 0) xml.append(" s=\"2\"");
                    xml.append("><v>").append(value).append("</v></c>");
                } else {
                    xml.append(" t=\"inlineStr\"><is><t xml:space=\"preserve\">")
                        .append(xmlEscape(value == null ? "" : String.valueOf(value)))
                        .append("</t></is></c>");
                }
            }
            xml.append("</row>");
        }
        return xml.append("</sheetData></worksheet>").toString();
    }

    private void entry(ZipOutputStream zip, String name, String content) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(content.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private String columnName(int zeroBased) {
        StringBuilder name = new StringBuilder();
        int value = zeroBased + 1;
        while (value > 0) {
            int remainder = (value - 1) % 26;
            name.insert(0, (char) ('A' + remainder));
            value = (value - 1) / 26;
        }
        return name.toString();
    }

    private String xmlEscape(String value) {
        StringBuilder escaped = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            if (c < 0x20 && c != '\t' && c != '\n' && c != '\r') continue;
            switch (c) {
                case '&' -> escaped.append("&amp;");
                case '<' -> escaped.append("&lt;");
                case '>' -> escaped.append("&gt;");
                case '"' -> escaped.append("&quot;");
                case '\'' -> escaped.append("&apos;");
                default -> escaped.append(c);
            }
        }
        return escaped.toString();
    }

    private static List<Object> row(Object... values) {
        return new ArrayList<>(Arrays.asList(values));
    }

    private static JSONObject requireObject(Object body) {
        if (body instanceof JSONObject) return (JSONObject) body;
        throw new IllegalArgumentException("Bentuk permintaan tidak valid.");
    }

    private static JSONArray requireArray(Object body) {
        if (body instanceof JSONArray) return (JSONArray) body;
        throw new IllegalArgumentException("Daftar pegawai tidak valid.");
    }

    private static String teks(JSONObject object, String key, String fallback) {
        if (object == null || object.isNull(key)) return fallback;
        return object.optString(key, fallback);
    }

    private static String namaBiaya(JSONObject object) {
        String nama = teks(object, "nama", "").trim();
        return nama.isEmpty() ? "Tanpa nama" : nama;
    }

    private static double angka(JSONObject object, String key) {
        if (!object.has(key) || object.isNull(key)) return 0;
        Object raw = object.opt(key);
        double value;
        if (raw instanceof Number) value = ((Number) raw).doubleValue();
        else if (raw instanceof String) {
            try {
                value = Double.parseDouble((String) raw);
            } catch (NumberFormatException ex) {
                throw new IllegalArgumentException("Angka harus valid.");
            }
        } else {
            throw new IllegalArgumentException("Angka harus valid.");
        }
        if (Double.isNaN(value) || Double.isInfinite(value)) throw new IllegalArgumentException("Angka harus valid.");
        return value;
    }

    private static void tidakNegatif(double value, String label) {
        if (value < 0) throw new IllegalArgumentException(label + " tidak boleh minus.");
    }

    private static boolean tanggalValid(String value) {
        if (!value.matches("\\d{4}-\\d{2}-\\d{2}")) return false;
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.ROOT);
        format.setLenient(false);
        ParsePosition position = new ParsePosition(0);
        return format.parse(value, position) != null && position.getIndex() == value.length();
    }
}
