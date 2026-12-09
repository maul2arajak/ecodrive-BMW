# EcoDrive i3 — Simulasi Efisiensi BMW i3

Aplikasi interaktif simulasi mengemudi BMW i3 berbasis Regresi Polinomial Orde 4, Golden Section Search, dan visualisasi 1.000 data sensor.
[vercel.json](https://github.com/user-attachments/files/36095253/vercel.json)

## Struktur Proyek
```text
ecodrive_i3_vercel/
├── index.html                      # Halaman utama (Splash Screen + 3 Tab)
├── vercel.json                     # Konfigurasi deploy Vercel
├── assets/
│   ├── logo-ecodrive.png           # Logo game transparan
│   ├── splash-bg.jpg               # Ilustrasi Splash Screen
│   ├── sprite-bmw-i3.png           # Sprite mobil pemain (BMW i3)
│   ├── sprite-traffic-red.png      # Sprite sedan merah
│   ├── sprite-traffic-amber.png    # Sprite hatchback kuning
│   ├── sprite-truck.png            # Sprite truk boks
│   └── sprite-battery.png          # Sprite pickup baterai
├── css/
│   └── styles.css                  # Styling minimalis & Splash Screen
└── js/
    ├── main.js                     # Entry point, Splash Screen & navigasi tab
    ├── data/
    │   └── dataset.js              # 1.000 data sensor BMW i3
    ├── models/
    │   └── regression.js           # Model polinomial Orde 1–4
    └── modules/
        ├── audio.js                # Efek suara (Web Audio API)
        ├── gameRenderer.js         # Renderer Canvas 2D berbasis aset sprite
        ├── game.js                 # Engine game 3-jalur, kontrol & HUD
        ├── gss.js                  # Golden Section Search (25 iterasi)
        └── lab.js                  # Grafik 1.000 data & kalkulator energi
```

## Cara Deploy ke Vercel
1. Upload seluruh isi folder ini ke repository GitHub.
2. Import di [vercel.com](https://vercel.com), pilih Framework Preset **Other**, lalu klik **Deploy**.

{
  "cleanUrls": true,
  "trailingSlash": false
}
