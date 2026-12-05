/**
 * Guillin Paysages — réception des saisies du tableau de bord.
 *
 * À coller dans GUILLIN_PAYSAGES_2026 : Extensions → Apps Script.
 * Déployer → Nouveau déploiement → Application Web
 *   - Exécuter en tant que : Moi
 *   - Qui a accès : Tout le monde
 * Copier l'URL /exec dans GS_WEBAPP_URL (index.html) et le jeton ci-dessous
 * dans GS_WEBAPP_TOKEN.
 *
 * Utile seulement quand le tableau de bord tourne hors de Claude (ex. GitHub
 * Pages). Dans l'artifact Claude, la page écrit via le connecteur Google Sheets.
 */
const SECRET = 'CHANGER-MOI'; // même valeur que GS_WEBAPP_TOKEN

const TABS = {
  retours: {
    name: 'Saisies Retours',
    header: ['Date saisie', 'ID planning', 'Client', 'Prestation', 'Heures réalisées', 'Nb personnes', 'Terminé', 'Remarques', 'Problèmes', 'Horodatage'],
    row: r => [fr(r.ts), r.id || '', r.client || '', r.presta || '', Number(r.heures) || 0, r.equipe || '', r.termine ? 'Oui' : 'Non', r.remarques || '', r.problemes || '', r.ts || ''],
  },
  clients: {
    name: 'Saisies Clients',
    header: ['Date saisie', 'Nom', 'Type', 'Zone', 'Email', 'Téléphone', 'Adresse', 'Notes', 'Horodatage'],
    row: c => [fr(c.ts), c.nom || '', c.type || '', c.zone || '', c.email || '', c.tel || '', c.adresse || '', c.notes || '', c.ts || ''],
  },
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.token !== SECRET) return json({ ok: false, error: 'jeton invalide' });
    lock.waitLock(20000);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const counts = {};
    Object.keys(TABS).forEach(k => {
      const items = Array.isArray(body[k]) ? body[k] : [];
      counts[k] = 0;
      if (!items.length) return;
      const sh = sheet(ss, TABS[k]);
      // Évite les doublons si la page renvoie une saisie déjà reçue (même horodatage)
      const last = sh.getLastRow();
      const tsCol = TABS[k].header.length;
      const seen = new Set(last > 1 ? sh.getRange(2, tsCol, last - 1, 1).getValues().map(r => String(r[0])) : []);
      const rows = items.filter(i => !seen.has(String(i.ts))).map(TABS[k].row);
      if (rows.length) sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      counts[k] = rows.length;
    });
    return json({ ok: true, counts });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function sheet(ss, t) {
  let sh = ss.getSheetByName(t.name);
  if (!sh) {
    sh = ss.insertSheet(t.name);
    sh.appendRow(t.header);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, t.header.length).setFontWeight('bold');
  }
  return sh;
}

function fr(ts) {
  const d = ts ? new Date(ts) : new Date();
  return Utilities.formatDate(d, 'Europe/Paris', 'dd/MM/yyyy HH:mm');
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
