# 🖥️ TehOS WE 1.2 (Web Edition)

Modern, böngészőben futó asztali környezet és ablakkezelő, amely a klasszikus asztali rendszerek hangulatát ötvözi a minimalista, sötét móddal és testreszabható színvilággal.

🌐 **Élő demó:** [tehsoft.github.io/webos](https://tehsoft.github.io/webos)

---

## ✨ Főbb funkciók

* **Ablakkezelés:** Mozgatható, átméretezhető, kis méretre helyezhető, maximalizálható és bezárható ablakok, élő tálcakezeléssel, ablakváltással és bal/jobb oldali rögzítéssel.
* **Teljes képernyős alkalmazásindító (Start menü):** Azonnali élő keresővel a belső alkalmazásokhoz, közvetlen Google-kereséssel (`Enter`), rendszerállapot-kijelzővel és gyorsjegyzettel.
* **Rendszerállapot és energiaellátás:** Indításkori bejelentkező képernyő, zárolás, kikapcsolási képernyő, valamint 1 perc tétlenség után automatikusan induló **Mátrix digitális eső képernyővédő**.
* **Dinamikus témaváltás:** Egyetlen kattintással váltható sötétvörös és mátrixzöld színvilág (színkorrekcióval a beágyazott weboldalakhoz).
* **Új rendszeralkalmazások (v1.2):**
  * ⚙️ **Beállítások:** felhasználónév, színséma, háttér, animációk, asztali óra és képernyővédő-időzítés testreszabása.
  * 📁 **TehOS Fájlkezelő:** virtuális mappák és fájlok, létrehozás, átnevezés, másolás, áthelyezés, Lomtár és visszaállítás, szöveges fájlok szerkesztése, importálás és letöltés. Elsődlegesen IndexedDB-t használ; ha ez nem érhető el, korlátozott tartalék módba vált.
  * 🔔 **Gyorsbeállítások és értesítési központ:** Ne zavarjanak mód, hangerő, hálózati állapot és értesítési előzmények.
  * 🕹️ **Web Dashers:** közvetlen Start-menü parancsikon a TehSoft Web Dashers oldalára.
* **PWA és offline mód:** HTTPS-en vagy localhoston telepíthető, és első betöltés után a statikus alkalmazásfájlokat gyorsítótárazza.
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
├── manifest.webmanifest    # PWA metaadatok
├── service-worker.js       # Offline gyorsítótár HTTPS/localhost környezetben
├── MODIFICATIONS.log       # A módosított fájlok naplója
├── assets/
│   └── tehos-icon.svg      # PWA ikon
├── LICENSE                 # GNU GPLv3 licenc
├── README.md               # Dokumentáció
├── CHANGELOG.md            # Javítások összefoglalója
├── tests/
│   └── smoke.test.cjs      # Függőség nélküli alaptesztek
├── scripts/
│   ├── expression.js      # Korlátozott kifejezésfeldolgozó a TehScripthez és a számológéphez
│   ├── core.js             # Rendszermag, ablakkezelés, Start menü és energiaellátás
│   ├── screensaver.js      # Automata Mátrix képernyővédő
│   ├── tehscript.js        # TehScript programnyelv értelmező és IDE
│   ├── pwa.js              # PWA telepítés és service worker regisztráció
│   └── apps/               # Önálló minialkalmazások logikája
│       ├── calculator.js   # Számológép
│       ├── focus.js        # Fókusz időzítő
│       ├── music.js        # Zenelejátszó
│       ├── paint.js        # Neon Paint rajzstúdió
│       ├── snake.js        # Neon Snake játék
│       ├── terminal.js     # TehOS Terminál
│       ├── system.js       # Beállítások, értesítések és gyorsbeállítások
│       └── file-manager.js # Virtuális fájlkezelő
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
        ├── system.css       # Rendszeralkalmazások és értesítések
        └── terminal.css
```

---

## 🚀 Használat és futtatás

Mivel a projekt tisztán **HTML, CSS és Vanilla JavaScript** alapokra épül (külső keretrendszerek és build lépések nélkül), a normál használatához **nem kell Node.js**:

1. Csomagold ki a projektet.
2. Nyisd meg az `index.html` fájlt egy modern böngészőben.
3. Vagy tedd fel HTTPS-t támogató statikus tárhelyre. A PWA-telepítés és a service worker csak HTTPS-en vagy localhoston működik; a közvetlen `file://` megnyitásnál a rendszer többi funkciója ettől függetlenül használható.

Fejlesztői klónozáshoz:
   ```bash
   git clone https://github.com/tehsoft/webos
   ```

---

## 🧪 Ellenőrzés

A projekt átadásakor az összes JavaScript-fájl szintaktikai ellenőrzése sikeres volt, és a TehScript / kifejezésfeldolgozó / számológép smoke tesztek is lefutottak. A rendszer használatához nem szükséges Node.js; a fejlesztői automatizált teszteléshez viszont a `node tests/smoke.test.cjs` parancs használható.

## ⌨️ Ablakkezelési gyorsbillentyűk

- `Alt + Tab`: váltás a megnyitott ablakok között.
- `Alt + Shift + Tab`: váltás visszafelé.
- `Alt + ←` / `Alt + →`: az aktív ablak balra vagy jobbra rögzítése.
- `Alt + ↑`: maximalizálás / visszaállítás.
- Dupla kattintás az ablak címsorán: maximalizálás / visszaállítás.

A böngésző biztonsági beállításaitól függően a helyi fájlhozzáférés korlátozott lehet. A Fájlkezelő ezért saját virtuális tárhelyet használ, nem böngészi szabadon a számítógép lemezét.

---

## 📄 Licenc

Ez a projekt a **GNU General Public License v3.0 (GPLv3)** licenc alatt érhető el – részletekért lásd a [LICENSE](LICENSE) fájlt.

---

*Készítette: **TehSoft** · AI-támogatott fejlesztéssel.*
