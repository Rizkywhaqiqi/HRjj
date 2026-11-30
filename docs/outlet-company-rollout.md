# CV otomatis berdasarkan outlet

Sumber: REKAPAN CV yang diberikan 30 November 2026, 35 entri / 5 CV.

Migrasi 0019 menambah outlet_companies dan memetakan 34 outlet memakai nama lengkap dan kode brand. Tidak memperbarui employees, employee_placements, salary_changes, atau snapshot surat. Catatan JLY Mega Mall tutup 30 September 2026 membuat outlet baru nonaktif; record lama tidak dinonaktifkan secara diam-diam. Green Lake tidak diberi tanggal tutup karena sumber hanya mencantumkan bulan.

JOJO X JLY SUWIGNYO dikonfirmasi pengguna ikut JLY, CV Rasa Manis Nusantara. Migrasi 0020 melengkapi outlet tersebut dan memperbaiki master brand-nya tanpa mengubah penempatan karyawan lama. Nama pendek lokasi seperti Gaia Mall tidak dicocokkan otomatis karena dipakai beberapa brand. Outlet yang belum dipetakan menampilkan petunjuk untuk melengkapi Master Outlet; pembuatan karyawan, import, dan mutasi ditahan sampai CV tersedia. Tidak ada lagi pilihan CV manual pada form karyawan.

Admin dengan akses semua brand mengatur Master Data → Outlet & CV → Tambah/Edit outlet (satu form dan satu tombol simpan). Perubahan hanya berlaku untuk penempatan berikutnya. Perbedaan CV karyawan lama diperbaiki lewat mutasi, menjaga jejak sebelum/sesudah dan verifikasi ulang. Server memeriksa pemetaan lagi dalam transaksi create/import/mutasi; companyId dari browser tidak dipercaya.

Produksi: runner build main menerapkan 0018, 0019, lalu 0020 secara berurutan dengan checksum dan named lock. Preview tidak melakukan migrasi. Fresh install: db:migrate lalu db:seed. Seed hanya mengisi pemetaan yang belum ada dan tidak menimpa pemetaan admin. Periksa brand berkode JOJO, GUULAK, JLY, ANA tersedia. Jika nama outlet berbeda dari rekap, periksa manual agar tidak membuat outlet ganda.

Uji penerimaan: tambah karyawan brand Jojo → JOJO AYANI → CV Multi Rasa Sentosa; pindah outlet ke JOJO MERDEKA → CV Jojo Natura Sentosa; import tanpa CV tetapi dengan outlet terpetakan; import CV yang tidak sesuai harus ditolak; cek riwayat lama setelah mutasi.

Rekap yang diunggah ulang 30 November 2026 sudah diperiksa; pembagian 35 entri / 5 CV sama. Tidak ada perubahan diam-diam pada master atau riwayat karyawan hanya karena file diunggah ulang.

0020 juga mengisi pemetaan nama yang hanya berbeda spasi/tanda baca atau penulisan Saltbread dalam brand yang sama, hanya bila CV sumber tunggal dan belum ada pemetaan admin. Koreksi pribadi karyawan mempertahankan penempatan tersimpan dan tidak menulis ulang kolom organisasi.

0020 menonaktifkan master JLY Mega Mall sesuai catatan tutup 30 September 2026, tanpa menonaktifkan karyawan atau menghapus riwayat.

Master Outlet sekarang memakai katalog 35 outlet di src/modules/master-data/outlet-catalog.ts untuk menentukan brand dan CV dari nama lengkap. Nama dalam rekap menampilkan brand/CV baca-saja, dengan saran nama melalui datalist. Server mengabaikan ID brand/CV kiriman browser untuk outlet dalam katalog dan mencari pemilik aktif menurut kode brand + nama CV. Outlet baru di luar rekap tetap memerlukan pemetaan admin sekali agar tidak menebak badan usaha. Perubahan ini tidak mengisi ulang CV karyawan lama.
