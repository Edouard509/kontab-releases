# Kontab — Kontabilite ak Fakti pou Biznis Ayisyen

**Kontab** se yon lojisyèl kontabilite ak fakti ou telechaje epi enstale sou òdinatè ou (Windows, Mac, oswa Linux). Li fonksyone san entènèt — tout done yo anrejistre lokalman sou machin ou.

## Kisa Kontab ka fè kounye a (Vèsyon 1.0)

- **Plizyè antrepriz / kliyan** — jere plizyè biznis nan menm lojisyèl la (bon pou kontab ki gen plizyè kliyan)
- **Fakti** — kreye, modifye, voye, enprime/ekspòte an PDF, swiv estati (bwouyon, voye, peye, an reta)
- **Peman** — anrejistre peman konplè oswa pasyèl sou fakti
- **Kontak** — jere kliyan ak founisè
- **Depans** — anrejistre depans ak bòdwo founisè
- **Plan Kontab** — plan kontab pre-konfigire ki adapte pou Ayiti, ou ka ajoute pwòp kont ou
- **Taks** — to taks konfigirab (TCA 10% pre-chaje kòm egzanp, ou ka chanje l)
- **De lajan** — travay ak Goud Ayisyen (HTG) ak Dola Ameriken (USD) an menm tan, ak yon to echanj ou kontwole
- **Rapò** — Pwofi ak Pèt, Bilan, Aje Kont Kliyan (kilès dwe w kòb ak depi kilè)
- **3 lang** — Kreyòl Ayisyen, Français, English

## Enstalasyon

### Windows
1. Telechaje `Kontab-Setup-1.0.0.exe`
2. Doub-klike sou li epi swiv enstriksyon yo
3. Windows ka montre yon avètisman "Windows protected your PC" paske aplikasyon an poko gen yon sètifika siyati ki peye (pwosesis nòmal pou nouvo lojisyèl endepandan) — klike **More info → Run anyway**

### macOS
1. Telechaje `Kontab-1.0.0-mac.zip` (Intel) oswa `Kontab-1.0.0-arm64-mac.zip` (Apple Silicon / M1-M4)
2. Dekonprese l, deplase `Kontab.app` nan dosye Applications
3. Premye fwa: fè **Control-clic → Open** paske aplikasyon an poko siyen ak Apple (Gatekeeper ka bloke l otreman)

### Linux
1. Telechaje `Kontab-1.0.0.AppImage`
2. `chmod +x Kontab-1.0.0.AppImage`
3. `./Kontab-1.0.0.AppImage`

## Kote done yo anrejistre

Chak antrepriz gen pwòp fichye baz done (SQLite) li sou machin ou, nan dosye done aplikasyon an (`%APPDATA%\Kontab` sou Windows, `~/Library/Application Support/Kontab` sou Mac, `~/.config/Kontab` sou Linux). Pa gen okenn done ki voye sou entènèt.

**Konsèy:** fè kopi (backup) dosye sa a regilyèman — si w pèdi l, w pèdi done kontabilite w.

## Limit vèsyon sa a (enpòtan pou konnen)

- Kontab kenbe yon kontabilite **senplifye** (pozisyon kach + sa yo dwe w / sa ou dwe) — se pa yon sistèm kontabilite **an pati doub** (double-entry) konplè tankou gwo lojisyèl pwofesyonèl. Pou deklarasyon fiskal ofisyèl oswa odit, konsilte yon **kontab agreye**.
- To taks yo se sa **ou** konfigire — lojisyèl la pa gen règ fiskal ofisyèl DGI Ayiti, IRS, CRA, SAT, Receita Federal, elatriye entegre otomatikman. Verifye ak yon pwofesyonèl lokal anvan w depann sou li pou deklarasyon.
- Pa gen peyròl (salè anplwaye), envantè detaye, oswa entegrasyon labank otomatik nan vèsyon sa a.
- Pou kounye a lojisyèl la konfigire pou **Ayiti** an premye (HTG/USD, Kreyòl). Ou ka kreye yon antrepriz nan lòt peyi (Etazini, Kanada, Meksik, Brezil, Repiblik Dominikèn) ak lòt lajan, men règ fiskal spesifik a chak peyi pa (toujou) entegre.

## Pou devlopè — bati soti nan kòd sous la

```bash
npm install
npm run dev        # mode devlopman
npm run build:win  # bati enstalatè Windows
npm run build:mac  # bati pou macOS (mande yon Mac pou yon .dmg siyen)
npm run build:linux
```

Estrikti: Electron + React + TypeScript + SQLite (better-sqlite3), tout done lokal, san sèvè.
