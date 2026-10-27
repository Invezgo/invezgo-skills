# Invezgo Skills

Tanya data saham Indonesia langsung ke AI agent Anda.

Invezgo Skills adalah paket *skill* resmi yang membuat AI agent seperti **Hermes Agent**, **OpenClaw**, **Claude Code**, dan **Codex** dapat mengambil data Bursa Efek Indonesia (BEI/IDX) dari [Invezgo API](https://invezgo.com). Setelah dipasang, Anda cukup bertanya dengan bahasa sehari-hari, misalnya *"Broker mana yang paling banyak akumulasi BBCA minggu ini?"*, dan agent akan mengambil datanya sendiri.

## Daftar Isi

- [Apa yang Bisa Ditanyakan](#apa-yang-bisa-ditanyakan)
- [Persiapan](#persiapan)
- [Pilih Skill](#pilih-skill)
- [Cara Termudah: Minta Agent Memasangnya](#cara-termudah-minta-agent-memasangnya)
- [Pemasangan Manual](#pemasangan-manual)
  - [Hermes Agent](#hermes-agent)
  - [OpenClaw](#openclaw)
  - [Claude Code](#claude-code)
  - [Codex dan Agent Lain](#codex-dan-agent-lain)
- [Prompt Siap Pakai](#prompt-siap-pakai)
- [Fitur Otomatis](#fitur-otomatis)
- [Pemecahan Masalah](#pemecahan-masalah)
- [Untuk Developer](#untuk-developer)

## Apa yang Bisa Ditanyakan

| Topik | Contoh pertanyaan |
|---|---|
| Profil & harga saham | "Ringkas profil perusahaan BBCA dan pergerakan harganya sebulan terakhir." |
| Pergerakan pasar | "Apa saja top gainer dan top loser BEI pada 30 Desember 2024?" |
| Broker & bandarmologi | "Broker mana yang akumulasi bersih terbesar di TLKM selama Desember 2024?" |
| Asing & ritel | "Saham apa yang paling banyak dibeli asing pada 30 Desember 2024?" |
| Fundamental | "Bandingkan laba bersih kuartalan BBRI dan BMRI dalam 2 tahun terakhir." |
| Kepemilikan saham | "Siapa saja pemegang saham di atas 5% pada ASII?" |
| Screener | "Cari saham syariah yang naik hari ini dengan volume di atas 1 juta lembar." |
| Portofolio pribadi | "Ringkas portofolio saya: total nilai, untung/rugi, dan 3 saham terbesar." |

## Persiapan

Siapkan tiga hal berikut sebelum memasang skill.

**1. API key Invezgo**

Buat API key di [invezgo.com/id/setting/api](https://invezgo.com/id/setting/api). Data yang bisa diakses mengikuti paket langganan akun Anda.

> Perlakukan API key seperti password. Jangan menempelkannya di chat dengan AI dan jangan membagikannya ke orang lain.

**2. Node.js versi 18 atau lebih baru**

Buka terminal (Command Prompt/PowerShell di Windows, Terminal di macOS/Linux), lalu jalankan:

```bash
node --version
```

Jika muncul `v18` atau angka yang lebih besar, Node.js sudah siap. Jika muncul pesan *command not found*, unduh versi **LTS** dari [nodejs.org](https://nodejs.org), pasang, lalu tutup dan buka kembali terminal.

**3. AI agent yang bisa menjalankan perintah terminal**

Misalnya Hermes Agent, OpenClaw, Claude Code, atau Codex.

## Pilih Skill

Ada tiga skill. Anda boleh memasang semuanya; agent akan memilih skill yang sesuai dengan pertanyaan.

| Skill | Gunakan untuk |
|---|---|
| `invezgo-data` | Data pasar: profil emiten, harga, chart, order book, running trade, broker summary, asing/ritel, kepemilikan, laporan keuangan, berita, aksi korporasi |
| `invezgo-screener` | Mencari saham dengan kriteria (screener), preset screener, laporan insider dan pemegang saham di atas 5%/1% |
| `invezgo-personal-trading` | Data akun Anda sendiri: watchlist, portofolio, jurnal, realized trade, alert |

## Cara Termudah: Minta Agent Memasangnya

Salin prompt berikut, tempel ke AI agent Anda, lalu kirim. Agent akan memasang ketiga skill dan memandu Anda menyimpan API key.

```text
Tolong pasang Invezgo Skills untuk saya dari https://github.com/Invezgo/invezgo-skills

Lakukan langkah berikut:
1. Cek apakah Node.js versi 18 atau lebih baru sudah terpasang dengan menjalankan `node --version`. Jika belum, berhenti dan jelaskan cara memasangnya.
2. Clone repository tersebut ke folder sementara.
3. Salin tiga folder dari dalam folder `skills/` ke folder skill milikmu: invezgo-data, invezgo-screener, dan invezgo-personal-trading. Salin seluruh isi folder, termasuk subfolder scripts dan references.
4. Uji pemasangan dengan menjalankan `node scripts/run.mjs --list-tools` dari dalam folder invezgo-data yang sudah disalin.
5. Jelaskan cara menyimpan INVEZGO_API_KEY untuk agent ini secara aman. Jangan meminta saya menempelkan API key di chat ini.
6. Beri tahu saya jika saya perlu memulai sesi baru agar skill terbaca.
```

Setelah API key tersimpan, uji dengan prompt ini:

```text
Pakai skill invezgo-data untuk menampilkan sisa kuota API Invezgo saya, lalu tampilkan profil singkat BBCA.
```

## Pemasangan Manual

Ikuti bagian sesuai agent yang Anda gunakan.

### Hermes Agent

**1. Pasang skill**

```bash
hermes skills install Invezgo/invezgo-skills/skills/invezgo-data
hermes skills install Invezgo/invezgo-skills/skills/invezgo-screener
hermes skills install Invezgo/invezgo-skills/skills/invezgo-personal-trading
```

**2. Simpan API key**

Buka file `~/.hermes/.env`, tambahkan baris berikut, lalu simpan:

```bash
INVEZGO_API_KEY=api_key_anda
```

Hermes juga akan menanyakan `INVEZGO_API_KEY` secara otomatis jika belum diatur saat skill pertama kali digunakan.

**3. Muat ulang skill**

Ketik `/reload-skills` di chat Hermes, atau mulai sesi baru.

**4. Gunakan**

Panggil skill dengan slash command, atau cukup bertanya biasa:

```text
/invezgo-data Tampilkan top gainer dan top loser BEI pada 2024-12-30 dalam bentuk tabel.
```

### OpenClaw

**1. Salin skill**

macOS / Linux:

```bash
git clone https://github.com/Invezgo/invezgo-skills.git
mkdir -p ~/.agents/skills
cp -R invezgo-skills/skills/invezgo-* ~/.agents/skills/
```

Windows (PowerShell):

```powershell
git clone https://github.com/Invezgo/invezgo-skills.git
New-Item -ItemType Directory -Force "$HOME\.agents\skills"
Copy-Item -Recurse invezgo-skills\skills\invezgo-* "$HOME\.agents\skills\"
```

**2. Simpan API key**

Buka file `~/.openclaw/openclaw.json` dan tambahkan bagian `skills` berikut. Jika file sudah berisi pengaturan lain, cukup tambahkan bagian `skills` tanpa menghapus isi yang sudah ada.

```json
{
  "skills": {
    "entries": {
      "invezgo-data": { "apiKey": "api_key_anda" },
      "invezgo-screener": { "apiKey": "api_key_anda" },
      "invezgo-personal-trading": { "apiKey": "api_key_anda" }
    }
  }
}
```

**3. Mulai sesi baru**

OpenClaw membaca skill baru saat sesi baru dimulai.

**4. Gunakan**

```text
Pakai skill invezgo-data. Broker mana yang akumulasi bersih terbesar di BBCA selama 1-31 Desember 2024?
```

### Claude Code

**1. Salin skill**

macOS / Linux:

```bash
git clone https://github.com/Invezgo/invezgo-skills.git
mkdir -p ~/.claude/skills
cp -R invezgo-skills/skills/invezgo-* ~/.claude/skills/
```

Windows (PowerShell):

```powershell
git clone https://github.com/Invezgo/invezgo-skills.git
New-Item -ItemType Directory -Force "$HOME\.claude\skills"
Copy-Item -Recurse invezgo-skills\skills\invezgo-* "$HOME\.claude\skills\"
```

**2. Simpan API key**

Buka file `~/.claude/settings.json` dan tambahkan bagian `env`:

```json
{
  "env": {
    "INVEZGO_API_KEY": "api_key_anda"
  }
}
```

**3. Gunakan**

Mulai sesi Claude Code baru, lalu bertanya biasa atau panggil `/invezgo-data`.

### Codex dan Agent Lain

Agent lain yang mendukung format `SKILL.md` dapat memakai skill ini dengan langkah yang sama:

1. Salin folder `skills/invezgo-data`, `skills/invezgo-screener`, dan `skills/invezgo-personal-trading` ke folder skill milik agent. Untuk Codex, gunakan `~/.agents/skills/`.
2. Pastikan environment variable `INVEZGO_API_KEY` tersedia untuk terminal yang dijalankan agent.
3. Mulai sesi baru.

Beberapa agent menyaring environment variable yang mengandung kata `KEY` atau `SECRET` demi keamanan. Jika skill melaporkan `INVEZGO_API_KEY belum diatur` padahal sudah Anda isi, periksa pengaturan environment pada agent tersebut.

Jika agent Anda belum mendukung skill, minta agent membaca file `SKILL.md` secara langsung:

```text
Baca file skills/invezgo-data/SKILL.md di repository invezgo-skills dan ikuti instruksinya untuk menjawab pertanyaan saham saya.
```

## Prompt Siap Pakai

Salin, ganti kode saham atau tanggal sesuai kebutuhan, lalu kirim ke agent. Gunakan tanggal hari bursa dengan format `YYYY-MM-DD`.

### Data pasar

```text
Pakai skill invezgo-data. Tampilkan profil singkat BBCA: sektor, bidang usaha, direksi, dan pemegang saham utama. Sajikan dalam poin-poin singkat.
```

```text
Pakai skill invezgo-data. Tampilkan 10 top gainer dan 10 top loser BEI pada 2024-12-30 dalam tabel berisi kode, harga, dan persentase perubahan.
```

```text
Pakai skill invezgo-data. Tampilkan chart harian BBRI dari 2024-10-01 sampai 2024-12-31, lalu jelaskan tren, harga tertinggi, dan harga terendahnya.
```

```text
Pakai skill invezgo-data. Tampilkan order book BBCA saat ini dan jelaskan apakah tekanan beli atau jual yang lebih dominan.
```

### Broker & bandarmologi

```text
Pakai skill invezgo-data. Analisis broker summary BBCA dari 2024-12-01 sampai 2024-12-31 untuk semua investor di pasar reguler. Tampilkan 5 broker net buy dan 5 broker net sell terbesar.
```

```text
Pakai skill invezgo-data. Saham apa saja yang paling banyak diakumulasi asing pada 2024-12-30? Tampilkan 10 teratas.
```

```text
Pakai skill invezgo-data. Lacak aktivitas broker YP di saham TLKM dari 2024-12-01 sampai 2024-12-31. Apakah broker tersebut cenderung akumulasi atau distribusi?
```

### Fundamental & kepemilikan

```text
Pakai skill invezgo-data. Tampilkan laporan laba rugi kuartalan BMRI untuk 8 kuartal terakhir, lalu jelaskan tren pendapatan dan laba bersihnya.
```

```text
Pakai skill invezgo-data. Siapa saja pemegang saham di atas 5% pada ASII, dan bagaimana perubahan komposisinya dalam 12 bulan terakhir berdasarkan data KSEI?
```

```text
Pakai skill invezgo-data. Tampilkan berita dan keterbukaan informasi terbaru untuk BBCA, lalu ringkas poin pentingnya.
```

### Screener

```text
Pakai skill invezgo-screener. Cari saham syariah yang harga penutupannya naik dari hari sebelumnya dengan volume di atas 1 juta lembar. Tampilkan formula yang kamu gunakan, lalu hasilnya dalam tabel.
```

```text
Pakai skill invezgo-screener. Cari saham dengan RSI(14) di bawah 30. Baca referensi formula terlebih dahulu, tampilkan formulanya, lalu jalankan.
```

```text
Pakai skill invezgo-screener. Tampilkan transaksi insider terbaru untuk BBCA dari 2024-10-01 sampai 2024-12-31.
```

### Portofolio & jurnal pribadi

```text
Pakai skill invezgo-personal-trading. Ringkas portofolio saya: total nilai, untung/rugi, alokasi per sektor, dan 3 saham dengan porsi terbesar.
```

```text
Pakai skill invezgo-personal-trading. Evaluasi realized trade saya dari 2024-01-01 sampai 2024-12-31: win rate, total profit, transaksi untung terbesar, dan rugi terbesar.
```

```text
Pakai skill invezgo-personal-trading. Buat alert bernama "BBCA tembus 10.000" yang aktif jika BBCA ditutup di atas 10.000, dicek setiap 5 menit. Tunjukkan dulu data yang akan dikirim dan tunggu konfirmasi saya.
```

### Instruksi permanen (opsional)

Tempel teks berikut ke memori, *custom instructions*, atau file `AGENTS.md` agent Anda agar agent selalu memakai skill dengan cara yang benar:

```text
Untuk semua pertanyaan tentang saham Indonesia (BEI/IDX), gunakan Invezgo Skills:
- invezgo-data untuk data pasar, broker, kepemilikan, fundamental, dan berita.
- invezgo-screener untuk mencari saham berdasarkan kriteria dan laporan insider.
- invezgo-personal-trading hanya untuk data akun saya sendiri.
Selalu konfirmasikan kode saham atau broker jika ragu, gunakan tanggal hari bursa, dan sajikan hasil dalam tabel atau poin singkat, bukan JSON mentah.
Minta persetujuan saya sebelum menambah, mengubah, atau menghapus data akun saya.
Jangan pernah meminta atau menampilkan API key saya.
```

## Fitur Otomatis

| Fitur | Penjelasan |
|---|---|
| Cache | Hasil request disimpan sementara (60 detik, atau 5 detik untuk data realtime) agar pertanyaan berulang tidak menghabiskan kuota. Data akun pribadi otomatis diperbarui setelah Anda mengubahnya. |
| API key cadangan | Jika Anda punya lebih dari satu API key, isi environment variable `INVEZGO_ADDITIONAL_API_KEYS` dengan key cadangan (dipisah koma). Saat batas request tercapai (HTTP 429), skill otomatis berpindah ke key berikutnya. |
| Validasi argumen | Kesalahan seperti tanggal kosong atau nilai pilihan yang salah langsung dijelaskan tanpa memakai kuota. |
| Pesan error yang jelas | Setiap error disertai penyebab dan langkah perbaikan. |

## Pemecahan Masalah

| Pesan atau gejala | Penyebab | Solusi |
|---|---|---|
| `INVEZGO_API_KEY belum diatur` | API key belum tersimpan atau belum terbaca oleh agent | Simpan API key sesuai bagian pemasangan agent Anda, lalu mulai sesi baru. |
| `node: command not found` | Node.js belum terpasang | Pasang Node.js LTS dari [nodejs.org](https://nodejs.org), lalu buka ulang terminal dan agent. |
| `HTTP 401` | API key salah atau kedaluwarsa | Buat API key baru di [invezgo.com/id/setting/api](https://invezgo.com/id/setting/api). |
| `HTTP 402` | Paket langganan belum mencakup data tersebut | Upgrade paket di [invezgo.com](https://invezgo.com). |
| `HTTP 429` | Batas request per menit atau kuota bulanan tercapai | Tunggu sesuai waktu yang disebutkan, atau tambahkan `INVEZGO_ADDITIONAL_API_KEYS`. |
| Data kosong | Tanggal yang diminta adalah hari libur atau akhir pekan | Gunakan tanggal hari bursa. |
| Agent tidak memakai skill | Skill belum terbaca | Mulai sesi baru, atau sebutkan nama skill di awal prompt, misalnya "Pakai skill invezgo-data". |

## Untuk Developer

Setiap folder skill berdiri sendiri sehingga dapat dipasang satu per satu:

```text
skills/
├── invezgo-data/
│   ├── SKILL.md                    instruksi untuk agent
│   ├── agents/openai.yaml          metadata tampilan untuk Codex
│   ├── references/tool-reference.md  daftar tool dan argumen (generated)
│   └── scripts/
│       ├── run.mjs                 runner CLI (salinan runtime/run.mjs)
│       └── tools.mjs               registry tool (generated)
├── invezgo-screener/
└── invezgo-personal-trading/
runtime/run.mjs                     sumber runner: validasi, cache, rotasi API key
test/run.test.mjs                   pengujian runner dengan mock server
```

Menjalankan tool secara langsung:

```bash
cd skills/invezgo-data
node scripts/run.mjs --list-tools
node scripts/run.mjs --help top-change
node scripts/run.mjs top-change date=2024-12-30
node scripts/run.mjs top-change date=2024-12-30 --dry-run   # tampilkan request tanpa mengirim
```

Environment variable yang didukung:

| Variabel | Keterangan |
|---|---|
| `INVEZGO_API_KEY` | API key utama (wajib) |
| `INVEZGO_ADDITIONAL_API_KEYS` | API key cadangan, dipisah koma |
| `INVEZGO_CACHE` | Isi `0` untuk menonaktifkan cache |
| `INVEZGO_BASE_URL` | Base URL API, default `https://api.invezgo.com` |

`scripts/tools.mjs`, `scripts/run.mjs`, dan `references/tool-reference.md` dihasilkan dari spesifikasi OpenAPI Invezgo menggunakan generator di repository SDK (`python codegen/generate.py skills`). Ubah `runtime/run.mjs` atau generator, bukan file hasil generate.

```bash
node --test test/run.test.mjs
```

## Tautan

- [Invezgo](https://invezgo.com)
- [Dokumentasi Invezgo API](https://api.invezgo.com/documentation)
- [Membuat API key](https://invezgo.com/id/setting/api)
- [Riwayat perubahan](CHANGELOG.md)
