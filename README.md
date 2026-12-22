# 🖥️ TehOS WE (Web Edition)

Modern, böngészőben futó asztali környezet és ablakkezelő, amely a klasszikus asztali rendszerek hangulatát ötvözi a minimalista, sötét móddal és testreszabható színvilággal.

🌐 **Élő demó:** [tehsoft.github.io/webos](https://tehsoft.github.io/webos)

---

## ✨ Főbb funkciók

* **Teljes értékű ablakkezelés:** Mozgatható, kis méretre helyezhető, maximalizálható és bezárható ablakok, élő tálcakezeléssel.
* **Teljes képernyős alkalmazásindító (Start menü):** Azonnali élő keresővel a belső alkalmazásokhoz, közvetlen Google-kereséssel (`Enter`), rendszerállapot-kijelzővel és gyorsjegyzettel.
* **Dinamikus témaváltás:** Egyetlen kattintással váltható sötétvörös és mátrixzöld színvilág.
* **Beépített alkalmazások:**
  * 🎵 **Zenelejátszó:** Helyi hangfájlok (`.mp3`, `.wav`, `.ogg` stb.) betöltése és lejátszása közvetlenül a böngészőből, animált bakelitlemezzel.
  * ⏱️ **Fókusz időzítő:** Pomodoro alapú munka- és pihenőciklus-számláló.
  * 🐍 **Neon Snake:** Klasszikus kígyós játék nyílbillentyűs és `WASD` irányítással.
  * 📝 **Jegyzettömb:** Automatikusan mentődő (`localStorage`) jegyzetelő, szinkronizálva a Start menü gyorsjegyzetével.
  * 🌐 **Beágyazott webböngésző:** Előre beállított gyorselérésekkel (Google, OpenStreetMap térkép, Wikipédia, Internet Archive) és egyedi URL-megnyitással.
  * 💻 **Sajátgép & Rendszereszközök:** Meghajtó-áttekintő, valós idejű óra és dátum, valamint retró hangjelzések.

---

## 📁 Projekt felépítése

```text
webos/
├── index.html          # Fő HTML váz és ablakstruktúra
├── script.js           # Rendszermag, ablakkezelés, Start menü és jegyzetek
├── README.md           # Dokumentáció
├── scripts/
│   └── apps/           # Önálló minialkalmazások logikája
│       ├── focus.js    # Fókusz időzítő
│       ├── music.js    # Zenelejátszó
│       └── snake.js    # Neon Snake játék
└── styles/             # Moduláris stíluslapok
    ├── main.css        # Alap elrendezés, tálca, Start menü és témák
    └── apps.css        # Minialkalmazások egyedi dizájnja
```

---

## 🚀 Használat és futtatás

Mivel a projekt tisztán **HTML, CSS és Vanilla JavaScript** alapokra épül (külső keretrendszerek és build lépések nélkül), telepítés nélkül futtatható:

1. Nyisd meg az élő verziót: **[tehsoft.github.io/webos](https://tehsoft.github.io/webos)**
2. Vagy klónozd a repót, és nyisd meg az `index.html` fájlt bármely modern böngészőben:
   ```bash
   git clone https://github.com/tehsoft/webos
   ```

---

## 📄 Licenc

Ez a projekt a **GNU General Public License v3.0 (GPLv3)** licenc alatt érhető el – részletekért lásd a [LICENSE](LICENSE) fájlt.
