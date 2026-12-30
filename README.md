# 🖥️ TehOS WE 1.4 (Web Edition)

Modern, böngészőben futó asztali környezet és ablakkezelő, amely a klasszikus asztali rendszerek hangulatát ötvözi a minimalista, sötét móddal és testreszabható színvilággal.

🌐 **Élő demó:** [tehsoft.github.io/webos](https://tehsoft.github.io/webos) · [v1.4 release notes](release.md)

---

## ✨ Főbb funkciók

* **Ablakkezelés:** Mozgatható, átméretezhető, kis méretre helyezhető, maximalizálható és bezárható ablakok, élő tálcakezeléssel, ablakváltással és bal/jobb oldali rögzítéssel.
* **Teljes képernyős alkalmazásindító (Start menü):** Azonnali élő keresővel a belső alkalmazásokhoz, közvetlen Google-kereséssel (`Enter`), rendszerállapot-kijelzővel és gyorsjegyzettel.
* **Rendszerállapot és energiaellátás:** Indításkori bejelentkező képernyő, zárolás, kikapcsolási képernyő, valamint 1 perc tétlenség után automatikusan induló **Mátrix digitális eső képernyővédő**.
* **Témakezelés:** öt színséma (TehOS Classic, Mátrix, Óceán, Ibolya, Borostyán), egyedi kiemelőszín és témánként illeszkedő háttér.
  * Az alkalmazások szerkesztői, beviteli mezői, konzoljai, paneljei és kiemelései a kiválasztott témát követik; a szemantikus állapotszínek és a Paint palettája szándékosan külön maradnak.
* **Rendszeralkalmazások (v1.2 óta):**
  * ⚙️ **Beállítások:** felhasználónév, színséma, háttér, animációk, asztali óra és képernyővédő-időzítés testreszabása.
  * 📁 **TehOS Fájlkezelő:** `/` gyökérkönyvtárból szervezett virtuális mappák és fájlok, létrehozás, átnevezés, másolás, áthelyezés, Lomtár és visszaállítás, szöveges fájlok szerkesztése, importálás és letöltés. Elsődlegesen IndexedDB-t használ; ha ez nem érhető el, korlátozott tartalék módba vált.
  * 🔔 **Gyorsbeállítások és értesítési központ:** Ne zavarjanak mód, hangerő, hálózati állapot és értesítési előzmények.
  * 🕹️ **Web Dashers:** Start-menüből saját TehOS-ablakban nyitható meg a beágyazott böngészőkomponenssel.
* **PWA és offline mód:** HTTPS-en vagy localhoston telepíthető, és első betöltés után a statikus alkalmazásfájlokat gyorsítótárazza.
* **Új 1.3-as rendszeralkalmazások:**
  * 📊 **Feladatkezelő:** megnyitott TehOS-ablakok listája, előtérbe hozás és bezárás. A memória-/hardveradatok csak ott jelennek meg, ahol a böngésző hozzáférést biztosít.
  * 🗒️ **Notes Pro:** több, automatikusan mentett helyi jegyzet, keresés és Markdown-export.
  * 🧾 **Error Logger:** JavaScript-hibák és nem kezelt Promise-elutasítások naplózása és JSON-exportja.
  * 🕹️ **Web Dashers alkalmazásablak:** a játék külön TehOS-ablakban, a beépített iframe-megjelenítőn keresztül indul. A weboldal saját beágyazási szabályai továbbra is érvényesek.
* **TehOS WE 1.4 – Evolution Update:**
  * 🛟 **Backup Center:** hordozható JSON-mentés a rendszerbeállításokról, jegyzetekről, értesítésekről, asztali elrendezésről és a teljes virtuális fájlrendszer `/` gyökérkönyvtáráról. A fájlok bináris tartalma is bekerül a mentésbe.
  * ↩️ **Munkamenet-visszaállítás:** opcionálisan megjegyzi a megnyitott ablakokat, azok méretét, pozícióját, maximalizált/minimalizált állapotát, és a következő indításkor visszaállítja őket. Külső iframe-oldalakat nem nyit meg automatikusan.
  * ⌘ **Parancsközpont:** `Ctrl + K` (macOS-en `⌘ + K`) gyorskereső az alkalmazásokhoz és gyakori rendszer-műveletekhez, billentyűzetes navigációval.
* **Fejlettebb rendszerbeállítások:** öt témaváltozat, egyedi kiemelőszín, áttetszőség, rendszerhangok, hangerő.
* **Ablakkezelő 2.0:** a maximalizált ablak a jobb oldali dokkig tölti ki a használható területet; bal/jobb rögzítés viewport-mérethez igazítva, natív átméretezéssel és Alt+Tab váltással.
* **Asztal 2.0:** az asztali ikonok egérrel vagy érintéssel átrendezhetők, pozíciójuk helyben mentődik; a Beállításokból visszaállítható az alapelrendezés.
* **Fájlkezelő 2.0:** név szerinti keresés, típus/dátum/méret szerinti rendezés és képelőnézet támogatott fájloknál.
* **Hangerő és rendszerhang:** a csúszka a beépített zenelejátszó és a TehOS által generált hangjelzések hangerejét állítja. A böngésző biztonsági modellje miatt nem szabályozza más lapok vagy az operációs rendszer teljes hangerejét.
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
  * 💻 **Sajátgép & Rendszereszközök:** Gyökérkönyvtár-áttekintő (`/`), valós idejű óra és dátum, valamint retró hangjelzések.

---

## 📁 Projekt felépítése

A projekt tisztán **HTML, CSS és Vanilla JavaScript** alapokra épül (külső keretrendszerek és build lépések nélkül):

```text
webos/
├── index.html              # Fő HTML váz és ablakstruktúra
├── manifest.webmanifest    # PWA metaadatok
├── service-worker.js       # Offline gyorsítótár HTTPS/localhost környezetben
├── assets/
│   └── tehos-icon.svg      # PWA ikon
├── LICENSE                 # GNU GPLv3 licenc
├── README.md               # Projektismertető
├── .gitignore              # Fejlesztői és ideiglenes fájlok kizárása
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
│       ├── file-manager.js # Virtuális fájlkezelő
│       ├── productivity.js # Task Manager, Notes Pro és Error Logger
│       └── backup.js       # Backup Center és JSON export/import
└── styles/
    ├── main.css            # Alap elrendezés, tálca, Start menü és témák
    ├── screensaver.css     # Képernyővédő stílusa
    ├── tehscript.css       # TehScript IDE stílusa
    └── apps/               # Minialkalmazások egyedi stíluslapjai
        ├── backup.css      # Backup Center és parancsközpont
        ├── calculator.css
        ├── focus.css
        ├── music.css
        ├── paint.css
        ├── snake.css
        ├── system.css      # Rendszeralkalmazások és értesítések
        ├── productivity.css # Produktivitási alkalmazások
        └── terminal.css
```

---

## 🗂️ Virtuális fájlrendszer

A TehOS saját fájlrendszere a `/` gyökérkönyvtárból indul. A mappák útvonalai például `/Dokumentumok` vagy `/Asztal`; ez a böngésző helyi tárhelyén kezelt virtuális struktúra, nem a számítógép fizikai lemezeinek elérése. A gyökér belső tárolási jelölése `parentId: null`, ezért a korábbi v1.3-as fájlokhoz nincs szükség migrációra.

## 🚀 Használat és futtatás

1. Csomagold ki a projektet.
2. Nyisd meg az `index.html` fájlt egy modern böngészőben.
3. Vagy tedd fel HTTPS-t támogató statikus tárhelyre. A PWA-telepítés és a service worker csak HTTPS-en vagy localhoston működik; a közvetlen `file://` megnyitásnál a rendszer többi funkciója ettől függetlenül használható.

Fejlesztői klónozáshoz:
   ```bash
   git clone https://github.com/tehsoft/webos
   ```

---

## 🧪 Ellenőrzés

A v1.4 kiadási csomag elkészítésekor az összes JavaScript-fájl Node.js szintaktikai ellenőrzése sikeres volt. A HTML helyi hivatkozásai, a manifest JSON-szerkezete, a service worker gyorsítótárlistája és a CSS-fájlok szintaxisa szintén ellenőrizve lett. A Node.js kizárólag fejlesztői ellenőrzésre szolgált; a TehOS futtatásához nem szükséges.

## ⌨️ Gyorsbillentyűk

- `Alt + Tab`: váltás a megnyitott ablakok között.
- `Alt + Shift + Tab`: váltás visszafelé.
- `Alt + ←` / `Alt + →`: az aktív ablak balra vagy jobbra rögzítése.
- `Alt + ↑`: maximalizálás / visszaállítás.
- `Ctrl + K` / `⌘ + K`: TehOS Parancsközpont.
- Dupla kattintás az ablak címsorán: maximalizálás / visszaállítás.
- Az asztali ikonok egérrel vagy érintéssel áthúzhatók; a Beállításokban visszaállítható az alapelrendezés.

A böngésző biztonsági beállításaitól függően a helyi fájlhozzáférés korlátozott lehet. A Fájlkezelő ezért saját virtuális tárhelyet használ, nem böngészi szabadon a számítógép lemezét.

---

## 📄 Licenc

Ez a projekt a **GNU General Public License v3.0 (GPLv3)** licenc alatt érhető el – részletekért lásd a [LICENSE](LICENSE) fájlt.

---

*Készítette: **TehSoft** · AI-támogatott fejlesztéssel.*
