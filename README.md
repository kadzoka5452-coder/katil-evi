# Katil Evi

Arkadaşlarınla (en fazla 4 kişi) oynanan 2D online korku–soruşturma oyunu.
Karavanla olay yerine gidin, kayıp insanları bulun (diriyse kurtarın, ölüyse kayda geçirin),
cihazlarla kanıt toplayıp şüphelinin ne olduğunu (insan, ruh ya da canavar) bulun, raporu doldurun ve para kazanın.

- Telefondan ve bilgisayardan tarayıcıda oynanır, kurulum yok.
- Online: biri **Oda Kur** der, diğerleri 4 harfli kodla ya da `…/#KOD` linkiyle **Katıl**ır (PeerJS, eşler arası).
- Kontroller Yeşiltepe gibi: dokun = yürü / kullan, basılı tut = takip et, iki kez dokun = koş, Eğil düğmesi, 😊 = ifadeler.
  PC: WASD, Shift koş, E etkileşim, C eğil, F cihaz kullan, 1-4 envanter, Q ifadeler.

Dosyalar: `data.js` (harita, şüpheliler, kanıtlar), `core.js` (çarpışma, yol bulma, vaka üretimi), `draw.js` (piksel çizimler),
`game.js` (şüpheli yapay zekâsı ve oyun kuralları), `render.js` (kamera, ışık, ana menü masası), `ui.js` (kontroller, konsol, sesler),
`net.js` (online), `char.js` (Yeşiltepe karakter çizimi). Fikir listesi ve plan: `FIKIRLER.md`.

## 2. aşama (yapıldı)
- 🛒 Konsolda mağaza: cihazlar, takviyeler, ritüel eşyaları, tuzaklar
- 👁️ 10 şüpheli, 7 kanıt türü, her şüphelinin kendi davranışı
- 😨 Korku göstergesi ve korkuya bağlı av döngüsü
- 🏅 Her vakada 2 yan görev
- 💬 Hızlı mesajlar, 📍 işaret, 🎙️ yakınlık tabanlı sesli sohbet (Ayarlar → Sesli sohbet; PC'de bas-konuş tuşu V)

## Menüler ve ayarlar
- 🖥️ Karavan konsolu bilgisayar arayüzü (KE-OS): yan menü, başlık çubuğu, saat, CRT efekti
- ⚙️ Ana menüde ve konsolda ayarlar: tam ekran, parlaklık, grafik kalitesi, görüş mesafesi, arayüz boyutu, ekran sarsıntısı, FPS sayacı, ana ses / efekt / ortam sesi, titreşim, sesli sohbet

## Büyük ev (2026-12-11)
- 🏠 15 odalı aile evi: 4 yatak/çocuk odası, salon, mutfak, yemek odası, banyo, tuvalet, çamaşırlık, koridor
- 🔒 Kilitli Çalışma Odası, Kiler ve Bodrum Hücresi; anahtarlar evdeki eşyalarda saklı (her vakada farklı yerde)
- ⬇️ Kilerden bodruma merdiven (Bodrum, Hücre, Kazan Dairesi)
- 👤 Kayıplar sadece evin içinde; en az biri kilitli odada ya da bodrumda
- 🧱 Karanlıkta duvar kenarları ve kapılar seçilir; küçük eşyaların çarpışması kendi boyutunda
