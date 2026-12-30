# 🚀 TehOS WE (Web Edition) v1.4 — Evolution Update

A **TehOS WE v1.4** a v1.3 Core & Productivity kiadására épül. A középpontban a helyi adatok hordozhatósága, a megszakítás nélküli munkavégzés, a gyorsabb rendszerhasználat és az egyszerűbb virtuális fájlrendszer áll.

🌐 **Élő demó:** [tehsoft.github.io/webos](https://tehsoft.github.io/webos)

---

## ✨ Újdonságok ebben a kiadásban

### 🛟 TehOS Backup Center

- **Teljes rendszermentés:** a rendszerbeállítások, hangerő, értesítési előzmények, Jegyzettömb, Notes Pro, Error Logger, fókuszszámláló, asztali ikonelrendezés és ablakpreferenciák exportálhatók egyetlen JSON-fájlba.
- **Virtuális fájlrendszer mentése:** a `/` gyökérkönyvtár mappái, fájljai és a Lomtár elemei is bekerülnek a mentésbe.
- **Bináris fájlok támogatása:** az IndexedDB-ben tárolt képek és más bináris tartalmak is megőrződnek a JSON-mentésben.
- **Gyökérútvonal-metaadat:** az új mentések `virtualFiles.rootPath` mezője `/` értéket tartalmaz.
- **Visszaállítás:** a TehOS ellenőrzi a mentés formátumát és a fájlrendszer-hivatkozásokat, majd megerősítést kér, mielőtt lecseréli a jelenlegi helyi adatokat.
- **Helyi működés:** a mentés a böngészőben készül; nem történik automatikus feltöltés külső szerverre.

### 🗂️ Egyszerű, `/` gyökérkönyvtáras fájlrendszer

- A virtuális fájlrendszer egyetlen gyökérkönyvtárból, a `/` útvonalból indul.
- Példa útvonalak: `/Dokumentumok`, `/Asztal`, `/Dokumentumok/Projektek`.
- A Fájlkezelő teljes, kattintható útvonal-morzsamenüt jelenít meg; a gyökérre kattintva bármikor vissza lehet lépni a `/` könyvtárba.
- Az áthelyezés céljai között a gyökér `/ (gyökérkönyvtár)` néven szerepel.
- Az új mappák és fájlok neve nem tartalmazhat útvonal-elválasztó karaktert.
- A Sajátgép a TehOS gyökérkönyvtárának adatait mutatja, és továbbra sem állítja, hogy hozzáfér a számítógép fizikai lemezeihez.

**Tárolási és kompatibilitási megjegyzés:** a gyökér belső jelölése továbbra is `parentId: null`, a mappák pedig szülőmappa-azonosítókkal kapcsolódnak egymáshoz. Ez a modell már a korábbi verziókban is így működött, ezért a meglévő fájlokhoz nem kell migráció. A korábban készített v1.4 mentések továbbra is importálhatók; az új mentések emellett tartalmazzák a `rootPath: "/"` metaadatot. A virtuális `/` nem a számítógép operációs rendszerének valódi gyökérkönyvtára, hanem a böngésző helyi tárhelyén kezelt TehOS-fájlrendszer.

### ↩️ Munkamenet-visszaállítás

- Opcionálisan megjegyzi a megnyitott alkalmazásablakokat.
- Mentésre kerül az ablakok mérete, pozíciója, maximalizált és minimalizált állapota.
- A legutóbb aktív ablak előtérbe kerül a következő indításkor.
- A funkció a Backup Centerben kapcsolható be vagy ki.
- A külső iframe-oldalak, a Feladatkezelő, az Error Logger és maga a Backup Center nem nyílik meg automatikusan.

### ⌘ TehOS Parancsközpont

- `Ctrl + K` (macOS-en `⌘ + K`) billentyűkombinációval nyitható meg.
- Keresés a beépített alkalmazások és rendszer-műveletek között.
- Fel/le nyíllal navigálható, Enterrel indítható, Escape-pel bezárható.
- Az egérrel és érintőképernyővel is használható.

### ⚙️ PWA és rendszerintegráció

- A service worker cache-verzió frissült a gyökérkönyvtáras v1.4 buildhez, ezért a böngésző új alkalmazáscache-t hoz létre.
- Az új Backup Center JavaScript- és CSS-fájljai bekerültek az offline alkalmazáscsomagba.
- A manifest és a projektleírás verzióadatai frissültek.
- A projekt továbbra is HTML, CSS és Vanilla JavaScript alapú, kötelező buildfolyamat nélkül.

---

## 📋 Teljes változáslista

- **Új:** TehOS Backup Center teljes JSON-exporttal és importtal.
- **Új:** virtuális fájlok, mappák, Lomtár-elemek és bináris fájltartalmak mentése.
- **Új:** opcionális Session Restore az ablakok állapotának megőrzésével.
- **Új:** TehOS Parancsközpont `Ctrl + K` gyorsbillentyűvel.
- **Fejlesztés:** meghajtóbetűjel helyett egyszerű `/` gyökérkönyvtáras megjelenítés.
- **Fejlesztés:** teljes útvonal-breadcrumb, gyökérkönyvtár-célpont és útvonalbiztos új fájl-/mappanevek.
- **Fejlesztés:** az új biztonsági mentések a `/` gyökérútvonal-metaadatot is tartalmazzák.
- **Fejlesztés:** biztonságosabb mentés-visszaállítás formátum- és fájlrendszer-ellenőrzéssel.
- **Fejlesztés:** frissített PWA cache és offline fájllista.
- **Karbantartás:** kiadási csomagból eltávolítva a Git belső `.git` könyvtára és az egyéb fejlesztői maradványok.
- **Dokumentáció:** frissített README és ez a release.md.

---

## 🧪 Ellenőrzések

A gyökérkönyvtáras frissítéshez és a v1.4 kiadási csomaghoz elvégzett ellenőrzések:

- JavaScript szintaktikai ellenőrzés az összes `.js` fájlra.
- HTML-elemek, azonosítók és helyi erőforrás-hivatkozások ellenőrzése.
- `manifest.webmanifest` JSON-validálása.
- Service worker cache-listájának ellenőrzése a tényleges fájlokkal szemben.
- CSS fájlok szintaktikai feldolgozása.
- Headless Chromium felületi smoke teszt: indítás, gyökérútvonal és kattintható morzsamenü, útvonalbiztos fájlnevek, parancsközpont, munkamenet-visszaállítás és régi mentésformátum importja.
- Backup Center JSON-export/import teszt szövegfájl- és Blob-tartalommal; a tesztben a böngésző tárolórétege szimulált volt. A tartós IndexedDB-működés valós HTTPS/localhost tárhelyen külön kiadói ellenőrzést igényel.
- Kiadási ZIP integritásellenőrzése.

A TehOS normál futtatásához továbbra sem szükséges Node.js vagy buildfolyamat. A Node.js kizárólag fejlesztői ellenőrzéshez használható.

---

## 🚀 Helyi futtatás

1. Klónozd a tárolót:
   ```bash
   git clone https://github.com/tehsoft/webos
   ```
2. Nyisd meg az `index.html` fájlt egy modern böngészőben, vagy futtasd HTTPS-t támogató statikus tárhelyről. A PWA és a Service Worker HTTPS-en vagy `localhost` környezetben működik.

A normál használathoz nem szükséges Node.js.

---

💬 Hibát találtál vagy ötleted van? Nyiss egy új [Issue-t](https://github.com/tehsoft/webos/issues) a GitHub-adattárban!

### 🎨 Teljes témakonzisztencia-ellenőrzés

- Mind a 12 `styles/` alatti CSS-fájl át lett nézve, beleértve a fő asztali stílusokat, a TehScriptet, a képernyővédőt és az összes beépített alkalmazást.
- A TehScript IDE kódszerkesztője, konzolja, interaktív bemeneti sora, fókuszkerete, kurzora, kijelölése és helyőrző szövege a kiválasztott témát és az egyedi kiemelőszínt követi.
- A Terminál, Számológép, Fókusz, Zenelejátszó, Paint kezelőfelülete, Notes Pro, Feladatkezelő, Error Logger, Backup Center, Beállítások, Fájlkezelő, Start menü, értesítések, tálca, asztali ikonok, ablakvezérlők és zárolási képernyő közös téma-változókat használ a felületi színekhez.
- A fix piros/rózsaszín UI-kiemelések a kiválasztott téma kiemelőszínére lettek cserélve; az asztali ikonok, ablakvezérlők, gyorspanel-elválasztók, futó alkalmazás jelzők és a Fókusz felület díszítőelemei is témakövetők.
- A szemantikus állapotszínek (siker/hiba/online/offline és szünet mód), a Paint színpalettája, illetve a dedikált rajz- és játékfelületek fix színei szándékosan megmaradtak.
- A szerkeszthető mezők fókusz- és placeholder-állapotai, a kijelölés színe, valamint a billentyűzetes fókuszjelzések is témakövetők.
- A PWA gyorsítótár-verziója frissült (`tehos-we-shell-v1-4-theme-audit-r2`), így a böngésző friss CSS-csomagot tölt be.

**Témaellenőrzés:** mind a 12 CSS-fájl szintaktikai feldolgozása hibamentes; a 523 CSS-változóhivatkozás között nincs fel nem oldott változó. A headless Chromium számítottstílus-tesztje mind az öt témán (TehOS Classic/Red, Matrix, Ocean, Violet, Amber) 21 reprezentatív asztali és alkalmazás-elemet vizsgált, továbbá 25 placeholder-állapotot. Külön egyedi kiemelőszín-teszt igazolta, hogy a TehScript szerkesztő fókuszszegélye, kurzora és fókuszárnyéka az egyedi színt követi.
