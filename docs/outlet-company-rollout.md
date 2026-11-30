# CV otomatis berdasarkan outlet

Sumber: REKAPAN CV yang diberikan 30 November 2026, 35 entri / 5 CV.

Migrasi 0019 menambah outlet_companies dan memetakan 34 outlet memakai nama lengkap dan kode brand. Tidak memperbarui employees, employee_placements, salary_changes, atau snapshot surat. Catatan JLY Mega Mall tutup 30 September 2026 membuat outlet baru nonaktif; record lama tidak dinonaktifkan secara diam-diam. Green Lake tidak diberi tanggal tutup karena sumber hanya mencantumkan bulan.

JOJO X JLY SUWIGNYO belum diimpor: perlu konfirmasi brand utama atau model outlet bersama. CV berdasarkan sumber adalah CV Rasa Manis Nusantara. Nama pendek lokasi seperti Gaia Mall tidak dicocokkan otomatis karena dipakai beberapa brand. Outlet legacy yang belum dipetakan tetap memakai pemilihan CV dengan pemberitahuan pada form.

Admin dengan akses semua brand mengatur Master Data → Outlet → Simpan CV outlet. Perubahan hanya berlaku untuk penempatan berikutnya. Perbedaan CV karyawan lama diperbaiki lewat mutasi, menjaga jejak sebelum/sesudah dan verifikasi ulang. Server memeriksa pemetaan lagi dalam transaksi create/import/mutasi; companyId dari browser tidak dipercaya.

Produksi: runner build main menerapkan 0018 lalu 0019 secara berurutan dengan checksum dan named lock. Preview tidak melakukan migrasi. Fresh install: db:migrate lalu db:seed. Seed hanya mengisi pemetaan yang belum ada dan tidak menimpa pemetaan admin. Periksa brand berkode JOJO, GUULAK, JLY, ANA tersedia. Jika nama outlet berbeda dari rekap, periksa manual agar tidak membuat outlet ganda.

Uji penerimaan: tambah karyawan brand Jojo → JOJO AYANI → CV Multi Rasa Sentosa; pindah outlet ke JOJO MERDEKA → CV Jojo Natura Sentosa; import tanpa CV tetapi dengan outlet terpetakan; import CV yang tidak sesuai harus ditolak; cek riwayat lama setelah mutasi.
