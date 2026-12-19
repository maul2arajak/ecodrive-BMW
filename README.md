<p align="center">
  <img src="ecodrive_i3/assets/logo-ecodrive.png" alt="Logo EcoDrive i3" height="72" />
</p>

<h1 align="center">EcoDrive i3 — Simulasi Efisiensi BMW i3</h1>

<p align="center">
  <strong>Aplikasi Web Interaktif Simulasi Mengemudi BMW i3 Berbasis Regresi Polinomial Orde 4, Optimasi Golden Section Search, dan Analisis 1.000 Data Sensor</strong>
</p>

<p align="center">
  <a href="https://ecodrive-bmw.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-ecodrive--bmw.vercel.app-22C55E?logo=vercel&logoColor=white" alt="Live Demo Vercel" /></a>
  <img src="https://img.shields.io/badge/HTML5%20%2B%20Canvas%202D-E34F26?logo=html5&logoColor=white" alt="HTML5 Canvas" />
  <img src="https://img.shields.io/badge/JavaScript-Vanilla%20Modular-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-3.4-38BDF8?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Chart.js-4.4-FF6384?logo=chartdotjs&logoColor=white" alt="Chart.js" />
</p>

---

## Tentang Proyek

**EcoDrive i3** adalah aplikasi simulasi dan laboratorium numerik interaktif untuk mempelajari efisiensi konsumsi energi mobil listrik **BMW i3** berdasarkan **1.000 data sensor kecepatan dan energi (`Wh/km`)**.

Melalui model **Regresi Polinomial Orde 4** dan metode optimasi **Golden Section Search (GSS)**, aplikasi ini menemukan kecepatan paling hemat energi di titik optimum **$74{,}87\text{ km/h}$** (**$176{,}09\text{ Wh/km}$**), lalu menghadirkannya langsung dalam bentuk **game mengemudi 3-jalur**, **simulator iterasi optimasi**, dan **kalkulator prediksi jarak tempuh baterai 42,2 kWh**.

---

## Preview Tampilan Aplikasi (4 Layar Utama)

### 1. Splash Screen
Halaman pembuka bergaya *coastal highway* BMW i3 yang menyoroti inti metode numerik (*Polinomial Orde 4*, *Optimum 74,87 km/h*, dan *Golden Section Search*) dengan tombol langsung masuk ke permainan.

![Splash Screen EcoDrive i3](screenshots/1_splash_screen.png)

### 2. Tab 1 — Game Simulasi Mengemudi 3-Jalur & Kurva Energi Live
Pemain mengendarai **BMW i3** melintasi 3 jalur jalan raya sejauh **15 km** sambil menghindari lalu lintas, mengambil *pickup* baterai, menjaga kecepatan di zona paling hemat (`~74,87 km/h`), dan memantau posisi titik energi mobil secara langsung di atas **Kurva Polinomial Orde 4**.

![Simulasi Game EcoDrive i3](screenshots/2_simulasi_game.png)

### 3. Tab 2 — Optimasi Golden Section Search (25 Iterasi)
Visualisasi interaktif penyusutan interval $[a, b]$ menggunakan rasio emas ($\varphi = 0{,}618$) — baik selangkah demi selangkah (*manual / +1 Step*) maupun otomatis **25 iterasi** hingga konvergen pada **$74{,}8681\text{ km/h}$** (selisih hanya **$0{,}0002$** terhadap `fminbnd`), lengkap dengan tabel log iterasi.

![Optimasi Golden Section Search EcoDrive i3](screenshots/3_optimasi_gss.png)

### 4. Tab 3 — Lab 1.000 Data BMW i3, Perbandingan Regresi & Kalkulator Energi
Menampilkan *scatter plot* **1.000 data sensor BMW i3**, perbandingan kurva regresi **Orde 1 hingga Orde 4** beserta nilai **RMSE**, persamaan polinomial eksplisit, serta **Kalkulator Prediksi** lengkap dengan estimasi jarak tempuh baterai **42,2 kWh** dan rincian kontribusi tiap suku ($v^4, v^3, v^2, v, c_0$).

![Lab Data 1K dan Kalkulator Energi EcoDrive i3](screenshots/4_data_1k_kalkulator.png)

---

## Model Matematika & Metode Numerik

### Perbandingan Model Regresi (1.000 Data Sensor BMW i3)

| Orde Model | Nama Model | RMSE (`Wh/km`) | Keterangan |
| :---: | :--- | :---: | :--- |
| Orde 1 | Regresi Linear | `136.1382` | Tidak menangkap kenaikan hambatan angin di kecepatan tinggi |
| Orde 2 | Polinomial Orde 2 | `134.9868` | Menangkap bentuk kurva U dasar |
| Orde 3 | Polinomial Orde 3 | `134.9814` | Penyesuaian asimetri beban AC & aerodinamika |
| **Orde 4 ★** | **Polinomial Orde 4** | **`134.9776`** | **RMSE terendah — model utama simulasi & optimasi** |

**Persamaan Energi Polinomial Orde 4:**
$$E(v) = -2{,}066\times 10^{-6}v^4 + 6{,}231\times 10^{-4}v^3 - 0{,}0383v^2 - 1{,}2781v + 289{,}7554$$

### Hasil Optimasi Golden Section Search (Interval $[10, 125]\text{ km/h}$, Toleransi $0{,}001$)
- **Kecepatan Optimum ($v^*$):** `74.8681 km/h` *(referensi `fminbnd`: `74.8683 km/h`, selisih `0.0002`)*
- **Konsumsi Energi Minimum ($E(v^*)$):** `176.09 Wh/km`
- **Estimasi Jarak Tempuh (Baterai 42,2 kWh):** `239.7 km`
- **Karakteristik Zona Kecepatan:**
  - `< 45 km/h` — Boros akibat beban sistem tambahan & AC
  - `~ 74,87 km/h` — Zona paling efisien (*Optimum*)
  - `> 100 km/h` — Konsumsi melonjak akibat hambatan aerodinamika (angin)

---

## Struktur Proyek

```text
ecodrive-BMW/
├── README.md                           # Dokumentasi proyek & 4 preview aplikasi
├── screenshots/                        # 4 gambar render tampilan aplikasi
│   ├── 1_splash_screen.png
│   ├── 2_simulasi_game.png
│   ├── 3_optimasi_gss.png
│   └── 4_data_1k_kalkulator.png
└── ecodrive_i3/
    ├── index.html                      # Halaman utama (Splash Screen + 3 Tab)
    ├── vercel.json                     # Konfigurasi clean URLs untuk Vercel
    ├── assets/
    │   ├── logo-ecodrive.png           # Logo EcoDrive i3
    │   ├── splash-bg.jpg               # Ilustrasi Splash Screen BMW i3
    │   ├── sprite-bmw-i3.png           # Sprite mobil pemain (BMW i3)
    │   ├── sprite-traffic-red.png      # Sprite sedan lalu lintas
    │   ├── sprite-traffic-amber.png    # Sprite hatchback lalu lintas
    │   ├── sprite-truck.png            # Sprite truk boks
    │   └── sprite-battery.png          # Sprite pickup isi baterai
    ├── css/
    │   └── styles.css                  # Styling dark-dashboard & Splash Screen
    └── js/
        ├── main.js                     # Entry point, navigasi Splash & 3 Tab
        ├── data/
        │   └── dataset.js              # 1.000 titik data sensor BMW i3
        ├── models/
        │   └── regression.js           # Koefisien & evaluator Polinomial Orde 1–4
        └── modules/
            ├── audio.js                # Sintesis efek suara (Web Audio API)
            ├── gameRenderer.js         # Renderer Canvas 2D 3-jalur berbasis sprite
            ├── game.js                 # Engine game, kontrol, HUD & mode layar penuh
            ├── gss.js                  # Engine interaktif Golden Section Search (25 iterasi)
            └── lab.js                  # Grafik 1.000 data & kalkulator energi baterai
```

---

## Cara Menjalankan Lokal & Deploy

### Menjalankan Secara Lokal
Aplikasi ini berjalan 100% di sisi klien (*static web app*) tanpa perlu instalasi *backend* atau *build step*:

```bash
git clone https://github.com/maul2arajak/ecodrive-BMW.git
cd ecodrive-BMW/ecodrive_i3
python -m http.server 8000
```
Lalu buka browser ke **`http://127.0.0.1:8000`** (atau langsung kunjungi versi *live* di [ecodrive-bmw.vercel.app](https://ecodrive-bmw.vercel.app)).

### Deploy ke Vercel
1. Hubungkan repositori GitHub ini di [vercel.com](https://vercel.com).
2. Atur **Root Directory** ke `ecodrive_i3` dan pilih Framework Preset **Other**.
3. Klik **Deploy** — konfigurasi `ecodrive_i3/vercel.json` akan otomatis mengaktifkan *clean URLs*.
