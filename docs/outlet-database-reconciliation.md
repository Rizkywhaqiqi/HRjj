# Pembaruan database outlet–CV, 30 November 2026

Permintaan pengguna: perbarui database master outlet sesuai REKAPAN CV, bukan menambah alur autofill form.

Migrasi 0021 menyimpan acuan 35 outlet / 5 CV dan tabel nilai sebelum koreksi. Runner production menjalankan rekonsiliasi dalam transaksi sebelum mencatat versi migrasi. Pembaruan mencakup brand outlet dan referensi CV, termasuk pemetaan lama yang keliru. Nama lengkap dicocokkan dengan mengabaikan kapitalisasi, spasi, tanda baca, dan variasi Saltbread. Tidak menggunakan pencocokan nama pendek atau fuzzy. ID dan nama outlet yang sudah ada dipertahankan; outlet di luar rekap tidak diubah. Record yang belum ada dibuat hanya bila tidak ditemukan varian nama yang sesuai.

JOJO × JLY Suwignyo mengikuti JLY, CV Rasa Manis Nusantara, sesuai konfirmasi pengguna. JLY Mega Mall dinonaktifkan pada master outlet sesuai tanggal tutup 30 September 2026. Status aktif outlet lain tidak diubah. Catatan Green Lake Oktober 2026–Februari 2027 tidak diterjemahkan menjadi tanggal harian yang tidak diberikan.

`outlet_cv_reconciliation` menyimpan brand/CV/status aktif sebelum dan sesudah koreksi per lokasi dan versi acuan. Pengulangan versi yang sama tidak menghilangkan nilai sebelum koreksi pertama. Verifikasi menuntut seluruh 35 acuan tercakup dan tidak ada hubungan CV/brand yang bertentangan. Log build mencetak jumlah lokasi diperiksa, dikoreksi, serta jumlah acuan per CV, tanpa data pribadi karyawan.

Tabel employees, riwayat penempatan, kontrak, gaji dan snapshot surat tidak diperbarui. Perubahan ini memperbaiki master tempat kerja. Isi CV yang tersimpan pada profil karyawan lama tidak ditimpa oleh rekonsiliasi ini.

Pencocokan antar tabel menggunakan konversi utf8mb4 dan collation utf8mb4_unicode_ci secara eksplisit. Ini menangani perbedaan collation tabel lama production dengan tabel acuan baru tanpa mengubah collation tabel aplikasi. Tes integrasi mereproduksi tabel acuan 0900_ai_ci berdampingan dengan master unicode_ci.

Hasil 0021 production: 35 acuan tercakup, 38 lokasi cocok, 28 lokasi dikoreksi, 0 konflik. Migrasi 0022 melengkapi tiga nama lama yang teramati: Ana Greenlake City, JOJO Niaga SKW, JOJO Sui Pinyuh. JOJO Diponegoro SKW dan lokasi non-outlet memerlukan acuan tersendiri, sehingga tidak ditebak.
