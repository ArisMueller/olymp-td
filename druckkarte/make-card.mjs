// Macht aus karte.html die druckfertige PDF der Schriftrolle (Wahl «Übergabe: D1»).
// Aufruf: npm run karte            (Link: https://arismueller.github.io/yanndalf/)
//         npm run karte -- <link>  (anderer Link)
// Ergebnis: druckkarte/Yanndalf-Schriftrolle.pdf (A4 mit Schnittmarken, Karte A5)
// Wichtig: Erst drucken, wenn das Spiel unter diesem Link online ist (QR-Code testen!).
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import QRCode from 'qrcode';

const here = dirname(fileURLToPath(import.meta.url));
const link = process.argv[2] || 'https://arismueller.github.io/yanndalf/';
const short = link.replace(/^https?:\/\//, '').replace(/\/$/, '');

// QR-Code als Bild (dunkelbraun auf hell), Fehlerkorrektur «M»: verträgt kleine Flecken
const qr = await QRCode.toString(link, { type: 'svg', errorCorrectionLevel: 'M', margin: 0, color: { dark: '#2a1608', light: '#fbf5e4' } });

const html = readFileSync(join(here, 'karte.html'), 'utf8')
  .replaceAll('{{QR}}', qr)
  .replaceAll('{{LINK_KURZ}}', short)
  .replaceAll('{{LINK}}', link);
const temp = join(here, '_druck.html');
writeFileSync(temp, html);

const edge = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find((p) => existsSync(p));
if (!edge) throw new Error('Edge nicht gefunden');
const pdf = join(here, 'Yanndalf-Schriftrolle.pdf');
const res = spawnSync(edge, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  `--user-data-dir=${join(here, '.edge-profil')}`,
  '--virtual-time-budget=3000', // Zeit für Schriften und Bilder
  `--print-to-pdf=${pdf}`,
  pathToFileURL(temp).href,
], { stdio: 'inherit' });
rmSync(temp, { force: true });
rmSync(join(here, '.edge-profil'), { recursive: true, force: true });
if (res.status !== 0) throw new Error('Drucken hat nicht geklappt');
console.log(`PDF fertig: ${pdf}\nLink im QR-Code: ${link}`);
