# Alur HRjojo

HRjojo saat ini adalah HRIS administrasi karyawan dengan pencatatan kontrak, surat, verifikasi data, dan perubahan gaji. Modul keuangan belum merupakan mesin payroll: belum menghitung PPh 21, BPJS, THR, potongan, slip gaji, atau pembayaran bulanan.

## Sumber data dan pekerjaan

| Pekerjaan | Tempat memulai | Hasil |
| --- | --- | --- |
| Persiapan organisasi | Master Data → Outlet & CV | Outlet menentukan CV dan brand karyawan; hindari memilih ulang CV secara terpisah. |
| Karyawan masuk | Data Karyawan → Tambah / Impor | Profil karyawan dan penempatan awal. Periksa tanggal masuk dan identitas sebelum verifikasi. |
| Koreksi profil | Detail karyawan → Edit profil | Perubahan identitas; verifikasi dapat dibatalkan jika data terkait berubah. |
| Pindah penempatan | Detail karyawan → Mutasi penempatan | Outlet, CV, brand, dan jabatan mengikuti aturan penempatan, dengan alasan dan riwayat. |
| Dokumen kontrak lama | Kontrak & Pengingat → Catat kontrak yang sudah ada | Catatan periode kontrak; tidak membuat PDF dan tidak mengubah gaji keuangan. |
| Kontrak baru | Surat & Riwayat → Kontrak | Surat dan catatan kontrak dibuat bersama. Jangan catat periode yang sama lagi. |
| Perpanjangan kontrak | Pengingat / Kontrak → Buat surat perpanjangan | Surat kontrak berikutnya dan hubungan kontrak lama; pengingat mengikuti tanggal akhir kontrak baru. |
| Surat lainnya | Surat & Riwayat | Template bawaan, isi asli dan nomor disimpan; PDF dibuat ulang saat diunduh. |
| Perubahan gaji | Keuangan → Data Gaji → Pengajuan | Nominal berlaku sesuai tanggal setelah keputusan pemeriksa; pengaju tidak menyetujui sendiri. |
| Karyawan keluar | Proses nonaktif / keputusan kontrak | Alasan dan tanggal keluar, riwayat dipertahankan. Kontrak tidak diperpanjang hanya setelah hari terakhir kerja. |
| Pemeriksaan | Laporan / Pemeriksaan Data | Rekap sesuai izin; dugaan duplikat diperiksa manusia, tidak digabung otomatis. |

## Status yang harus dibedakan

- Aktif/nonaktif adalah status bekerja, bukan bukti sudah dibayar.
- Pada daftar keuangan, tetap/tidak tetap diturunkan dari jenis kontrak yang mencakup periode terpilih. Tidak ada isian klasifikasi kedua yang perlu disinkronkan. Tanpa kontrak untuk periode tersebut, klasifikasi belum ditentukan.
- Nominal dalam kontrak adalah isi perjanjian. Gaji efektif untuk keuangan berasal dari alur pengajuan gaji, bukan otomatis ditimpa saat surat dibuat.
- Status `RUNNING` pada catatan kontrak ditampilkan sebagai “Tercatat”; pengingat tanggal menjelaskan jatuh tempo. Catatan ini bukan bukti bahwa dokumen telah ditandatangani.
- Penyimpanan surat saat ini langsung mencatat surat dengan status internal `ISSUED`. Belum ada alur draf → persetujuan → tanda tangan elektronik. Jangan menganggap preview atau status ini sebagai bukti persetujuan pimpinan.

## Batas pengembangan

Rekrutmen tetap aplikasi terpisah, dengan pertukaran data melalui impor karyawan. Jangan menambah absensi atau payroll lengkap sebelum kebutuhan, aturan perhitungan, hak akses, dan penutupan periode ditentukan. Bila dibutuhkan persetujuan surat, bangun sebagai alur tersendiri dengan izin pemeriksa dan audit keputusan; jangan hanya mengganti label status.
