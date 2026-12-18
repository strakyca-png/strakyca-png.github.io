# Faktura – pila

Fakturace, která funguje bez signálu. Žádný server, žádné předplatné,
data zůstávají v telefonu.

---

## Jak to dostat na telefon

### 1. Založit úložiště na GitHubu

1. Na `github.com` se přihlas a dej **New repository**.
2. Jméno třeba `faktura`, nastav **Public** (u soukromého repozitáře
   Pages nefungují zdarma), zaškrtni **Add a README file**, **Create**.

### 2. Nahrát soubory

1. V repozitáři **Add file → Upload files**.
2. Vyber **všechny** soubory z této složky najednou. Jsou naschvál
   v jedné úrovni, bez podsložek, aby to šlo i z telefonu.
3. Dole **Commit changes**.

### 3. Zapnout Pages

1. **Settings → Pages**.
2. *Source*: **Deploy from a branch**, větev **main**, složka **/ (root)**, **Save**.
3. Počkej minutu až dvě. Nahoře se objeví adresa ve tvaru
   `https://TVEJMENO.github.io/faktura/`.

### 4. Přidat na plochu

1. Tu adresu otevři v Chromu **se signálem**.
2. Menu ⋮ → **Přidat na plochu**.
3. Hotovo. Od téhle chvíle aplikace funguje i bez signálu.

---

## Co funguje bez signálu

Vystavení faktury, položky, ceník, uložení zákazníci, výpočty, číselné
řady, náhled dokladu, archiv, tisk, záloha i obnova.

Signál potřebují jen dvě věci, obě nepovinné:

- **ARES** — vyhledání firmy podle IČO. Bez signálu vypíše chybu
  a údaje napíšeš ručně, nebo klepneš na uloženého zákazníka.
- **Diktování** — rozpoznávání řeči běží na serveru Googlu. Bez signálu
  mlčí a tlačítko to rovnou řekne. Mikrofon na systémové klávesnici
  funguje v aplikaci také.

---

## Jak to používat

**Číslo faktury se přiděluje až při „Vystavit"**, ne při otevření
formuláře. Rozepsaná a zahozená faktura tedy řadu neprohoří a v archivu
nevznikají díry.

- Hlavní řada: `202601`, `202602`, …
- Hotovostní řada: `501`, `502`, … jen u plateb hotově
- Na dokladu pak `č. 202603 (501)`
- Obě se 1. ledna resetují.

**Ceník** je to, co na place ušetří nejvíc času. U vyplněné položky
klepni na *Uložit do ceníku*; příště ji přidáš jedním klepnutím
i s jednotkou a cenou.

**Archiv** drží vystavené faktury i s opsanými údaji obou stran — když
později přejmenuješ zákazníka v adresáři, stará faktura se nezmění.
Vystavenou fakturu nejde smazat, jen **stornovat**; číslo zůstane
obsazené.

**Záloha.** Data žijí v tomto telefonu. Vyčištění dat prohlížeče je
smaže. Občas si je zazálohuj do souboru — záloha obsahuje hlavičku,
obrázky, zákazníky, ceník, číselné řady i celý archiv. Obnova přijme
i starou zálohu z první verze.

---

## Když něco upravím

Změněné soubory nahraj na GitHub znovu a **v `sw.js` zvyš `VERZE`**
(např. `faktura-v2.0.1`). Bez toho si telefon nechá starou uloženou
kopii a změny neuvidí.

---

## Soubory

| Soubor | K čemu je |
|---|---|
| `index.html` | stránka a rozvržení |
| `app.css` | vzhled a tiskový doklad |
| `penize.js` | částky v haléřích, formátování, data |
| `ulozeni.js` | jediné místo, které sahá na paměť prohlížeče |
| `cislovani.js` | číselné řady |
| `faktura.js` | rozepsaná faktura, vystavení, storno |
| `doklad.js` | vykreslení tiskového dokladu |
| `ares.js` | vyhledání v ARES |
| `hlas.js` | diktování |
| `polozky.js` | položky a ceník |
| `zakaznici.js` | uložení zákazníci |
| `archiv.js` | archiv vystavených faktur |
| `nastaveni.js` | hlavička, obrázky, záloha |
| `app.js` | propojení všeho |
| `sw.js` | offline vrstva |
| `manifest.webmanifest`, `icon-*.png` | ikona na ploše |

Částky se vnitřně počítají v celých haléřích, ne v desetinných číslech —
tím odpadá celá třída zaokrouhlovacích chyb.

---

## Co tahle aplikace není

Není to účetnictví a nehlídá platby. Nepárováním s bankou ani daňovým
přiznáním se nezabývá. Vystaví doklad, vytiskne ho a uloží — nic víc.

Údaj o zápisu v rejstříku a datum plnění jsou v dokladu připravené,
ale jestli je ve tvém režimu potřebuješ a v jaké podobě, ověř si
u účetní. Tohle je technické nastavení, ne daňová rada.
