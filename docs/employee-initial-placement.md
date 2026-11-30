# Koreksi data awal karyawan, 30 November 2026

Permintaan pengguna: analisis data bertumpuk, isi CV karyawan otomatis dari tempat kerja, gunakan alasan `perbaikan data awal` pada semua koreksi batch ini.

Migrasi 0023 menambah tabel audit koreksi karyawan dan referensi alias outlet. Transaksi production mengunci karyawan, memeriksa 35 outlet rekap, lalu memilih satu outlet utama per grup nama yang sama. Alias lama dinonaktifkan dan disimpan untuk riwayat. Karyawan pada alias dipindahkan referensinya ke ID utama; CV/brand mengikuti pemetaan yang terverifikasi. Karyawan aktif maupun nonaktif ikut dikoreksi. Status aktif, jabatan, tanggal masuk/keluar, nominal gaji, kontrak, dan snapshot surat tidak diperbarui.

Tambahan dari pengguna: Dapur Meranti, Gudang, Office, Operasional Management → CV Mutiara Anugerah Prima (record yang sudah ada). JOJO Diponegoro SKW → CV Jojo Natura Sentosa. Koreksi master tambahan ini ikut disimpan pada audit outlet sebelum CV karyawan diisi.

Setiap karyawan yang berubah mendapat tepat satu catatan penempatan baru beralasan `perbaikan data awal`. Nilai organisasi dan verifikasi sebelum perubahan disimpan dalam employee_initial_reconciliation. Verifikasi karyawan yang berubah dibatalkan untuk pemeriksaan ulang. Riwayat mutasi asli tidak ditimpa. Form mutasi diberi nilai awal alasan yang sama dan tetap dapat diedit.

Pemeriksaan setelah koreksi memastikan jumlah karyawan, status aktif dan jabatan tetap, serta CV/brand/outlet sesuai target. Nama+tanggal lahir yang sama ditandai sebagai kemungkinan duplikat, tanpa menggabungkan orang secara otomatis. Catatan penempatan yang identik dihitung untuk pemeriksaan. Pengulangan batch tidak menambah riwayat baru. Log production hanya berisi angka agregat dan nama lokasi yang belum terpetakan, tanpa nama/NIK karyawan.

Master Outlet menandai alias sebagai referensi riwayat, mencegah aktivasi ulang melalui aplikasi, dan menolak pembuatan outlet lain dengan kunci nama yang sama. Pilihan outlet pada form hanya menampilkan record utama yang aktif.

Koreksi karyawan memakai operasi set-based dalam kelompok maksimal 200 karyawan untuk membatasi query jarak jauh. Snapshot baru diverifikasi satu per karyawan dan dihubungkan ke audit dalam transaksi yang sama.

Hasil production: 413 karyawan tercakup, 409 CV kosong/placeholder diisi, 90 brand dikoreksi dan 86 referensi lokasi dirapikan. Enam grup alias outlet dinonaktifkan sebagai pilihan baru. Tidak ada konflik pemetaan atau duplikasi riwayat. Ada empat kelompok nama+tanggal lahir yang sama dan sepuluh karyawan aktif pada lokasi nonaktif. Halaman /reports/data-quality menyajikan kandidat untuk pemeriksaan HR, dengan izin report.view, employee.view, employee.view_private_fields serta scope brand server. Tidak ada penggabungan/penghapusan orang otomatis.

Pembacaan batas snapshot dan pemeriksaan akhir bulk memakai locking read agar tidak memakai snapshot transaksi lama ketika ada mutasi bersamaan. Pengecekan build production memverifikasi tautan 409 audit ke snapshot yang benar tanpa mengulangi koreksi data yang sudah tercatat.
