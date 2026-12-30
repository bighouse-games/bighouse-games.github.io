/**
 * Recebe as inscrições do beta de Songs of Solara numa planilha do Google.
 *
 * 1. Crie uma planilha nova no Google Sheets (ex.: "Beta Solara").
 * 2. Extensões > Apps Script, apague o que houver e cole este arquivo.
 * 3. Implantar > Nova implantação > App da Web.
 *    Executar como: Eu. Quem pode acessar: Qualquer pessoa.
 * 4. Copie o endereço que termina em /exec para BETA_ENDPOINT em
 *    songs-of-solara/beta.js e publique o site.
 */
function doPost(e) {
  var p = (e && e.parameter) || {};
  var email = String(p.email || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ ok: false, error: "email" });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(["data", "nome", "email", "idioma"]);
    var emails = sheet.getRange(1, 3, sheet.getLastRow(), 1).getValues().map(function (r) { return r[0]; });
    if (emails.indexOf(email) === -1) {
      sheet.appendRow([new Date(), clean(p.name), clean(email), clean(p.lang)]);
    }
  } finally {
    lock.releaseLock();
  }
  return reply({ ok: true });
}

// Texto que começa com = + - @ viraria fórmula na planilha.
function clean(value) {
  var text = String(value || "").slice(0, 254);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
