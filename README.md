# 🖥️ TehOS WE (Web Edition)

Modern, böngészőben futó asztali környezet és ablakkezelő, amely a klasszikus asztali rendszerek hangulatát ötvözi a minimalista, sötét móddal és testreszabható színvilággal.

🌐 **Élő demó:** [tehsoft.github.io/webos](https://tehsoft.github.io/webos)

---

## ✨ Főbb funkciók

* **Ablakkezelés:** Mozgatható, kis méretre helyezhető, maximalizálható és bezárható ablakok, élő tálcakezeléssel.
* **Teljes képernyős alkalmazásindító (Start menü):** Azonnali élő keresővel a belső alkalmazásokhoz, közvetlen Google-kereséssel (`Enter`), rendszerállapot-kijelzővel és gyorsjegyzettel.
* **Rendszerállapot és energiaellátás:** Indításkori bejelentkező képernyő, zárolás, kikapcsolási képernyő, valamint 1 perc tétlenség után automatikusan induló **Mátrix digitális eső képernyővédő**.
* **Dinamikus témaváltás:** Egyetlen kattintással váltható sötétvörös és mátrixzöld színvilág (színkorrekcióval a beágyazott weboldalakhoz).
* **Beépített alkalmazások:**
  * ⚡ **TehScript IDE:** Saját beépített programnyelv és kódszerkesztő (`def`, `print`, `input`, `random`, `if/else/end`, `repeat/end`, `repeat inf`, `sleep`, `break`, valamint rendszerhívások: `toast`, `theme`, `beep`, `open`).
  * ⌨️ **TehOS Terminál:** Parancssori felület parancselőzményekkel (`help`, `neofetch`, `theme`, `open`, `matrix`, `date`, `echo`, `clear`).
  * 🧮 **Számológép:** Reszponzív kalkulátor teljes fizikai billentyűzet-támogatással.
  * 🖌️ **Neon Paint:** Világító ecsettel működő rajzstúdió színválasztóval, ecsetmérettel és PNG-mentéssel.
  * 🎵 **Zenelejátszó:** Helyi hangfájlok (`.mp3`, `.wav`, `.ogg` stb.) betöltése és lejátszása közvetlenül a böngészőből, animált bakelitlemezzel.
  * ⏱️ **Fókusz időzítő:** Pomodoro alapú munka- és pihenőciklus-számláló.
  * 🐍 **Neon Snake:** Dinamikusan méreteződő, klasszikus kígyós játék nyílbillentyűs és `WASD` irányítással, Game Over állapottal és újrakezdéssel.
  * 📝 **Jegyzettömb:** Automatikusan mentődő (`localStorage`) jegyzetelő, szinkronizálva a Start menü gyorsjegyzetével.
  * 🌐 **Beágyazott webböngésző:** Előre beállított gyorselérésekkel (Google, OpenStreetMap térkép, Wikipédia, Internet Archive) és egyedi URL-megnyitással.
  * 💻 **Sajátgép & Rendszereszközök:** Meghajtó-áttekintő, valós idejű óra és dátum, valamint retró hangjelzések.

---

## 📁 Projekt felépítése

```text
webos/
├── index.html              # Fő HTML váz és ablakstruktúra
├── LICENSE                 # GNU GPLv3 licenc
├── README.md               # Dokumentáció
├── scripts/
│   ├── expression.js       # Korlátozott kifejezésfeldolgozó a TehScripthez és a számológéphez
│   ├── core.js             # Rendszermag, ablakkezelés, Start menü és energiaellátás
│   ├── screensaver.js      # Automata Mátrix képernyővédő
│   ├── tehscript.js        # TehScript programnyelv értelmező és IDE
│   └── apps/               # Önálló minialkalmazások logikája
│       ├── calculator.js   # Számológép
│       ├── focus.js        # Fókusz időzítő
│       ├── music.js        # Zenelejátszó
│       ├── paint.js        # Neon Paint rajzstúdió
│       ├── snake.js        # Neon Snake játék
│       └── terminal.js     # TehOS Terminál
└── styles/
    ├── main.css            # Alap elrendezés, tálca, Start menü és témák
    ├── screensaver.css     # Képernyővédő stílusa
    ├── tehscript.css       # TehScript IDE stílusa
    └── apps/               # Minialkalmazások egyedi stíluslapjai
        ├── calculator.css
        ├── focus.css
        ├── music.css
        ├── paint.css
        ├── snake.css
        └── terminal.css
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

## 🧪 Gyors ellenőrzés

A JavaScript fájlok szintaktikai ellenőrzése és az alap kifejezésfeldolgozó / TehScript / számológép tesztek Node.js-szel futtathatók:

```bash
node tests/smoke.test.cjs
```

---

## 📄 Licenc

Ez a projekt a **GNU General Public License v3.0 (GPLv3)** licenc alatt érhető el – részletekért lásd a [LICENSE](LICENSE) fájlt.

---

*Készítette: **TehSoft** · AI-támogatott fejlesztéssel.*
