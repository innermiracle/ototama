// スプレッドシートID（自動取得）
const SS = SpreadsheetApp.getActiveSpreadsheet();

// 1. データ取得用 (Webアプリからデータをもらう時)
function doGet(e) {
  const type = e.parameter.type; // 'kakusu' または 'ototama'
  let sheetName = "";

  if (type === "kakusu") {
    sheetName = "kakusu";
  } else if (type === "ototama") {
    sheetName = "ototama";
  } else {
    return ContentService.createTextOutput("Error: type not specified");
  }

  const sheet = SS.getSheetByName(sheetName);
  // A列(キー)とB列(値)のデータを全部取得 (データがない場合の考慮を追加)
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) {
     return ContentService.createTextOutput(JSON.stringify([])).setMimeType(ContentService.MimeType.JSON);
  }

  const data = sheet.getRange(2, 1, lastRow - 1, 2).getValues();

  // JSON形式で返す
  const json = JSON.stringify(data);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

// 2. データ登録用 (Webアプリから新しい漢字が送られてきた時)
function doPost(e) {
  try {
    // 送られてきたデータを解析
    const params = JSON.parse(e.postData.contents);
    const kanji = params.kanji;
    const kaku = params.kaku;

    if (!kanji || !kaku) {
      throw new Error("データが不足しています");
    }

    const sheet = SS.getSheetByName("kakusu");

    // 最終行に追加
    sheet.appendRow([kanji, kaku]);

    // 成功メッセージを返す
    const result = { status: "success", message: `「${kanji}」(${kaku}画) を登録しました` };
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    const result = { status: "error", message: error.toString() };
    return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
  }
}