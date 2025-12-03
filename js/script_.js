// 辞書データを保持する変数（Map形式で高速化）
let kanjiMap = new Map();
let ototamaMap = new Map();

// アプリ起動時にCSVを読み込む
window.addEventListener('DOMContentLoaded', async () => {
    try {
        // キャッシュ対策のため、ファイル名の後ろに現在時刻をつける(?t=...)
        const timestamp = new Date().getTime();
        await loadCsvData(`kakusu.csv?t=${timestamp}`, kanjiMap, 'kanji', 'kaku');
        await loadCsvData(`ototama.csv?t=${timestamp}`, ototamaMap, 'kana', 'tamasu');
        console.log("データ読み込み完了");
    } catch (error) {
        console.error(error);
        alert("CSVファイルの読み込みに失敗しました。\nGo Live (Live Server)で実行しているか確認してください。");
    }
});

// CSV読み込み用関数
async function loadCsvData(filename, mapStore, keyName, valName) {
    const response = await fetch(filename);
    //const response = await fetch(filename, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const text = await response.text();

    // 改行で分割
    const lines = text.split(/\r\n|\n/);
    // ヘッダー行を取得して列の位置を特定
    const headers = lines[0].split(',');
    // BOM(文字化け防止コード)が含まれている場合の対策
    const cleanKeyName = keyName.trim();

    // ヘッダーからインデックスを探す（簡易的な実装）
    let keyIdx = -1;
    let valIdx = -1;

    headers.forEach((h, index) => {
        if (h.includes(keyName)) keyIdx = index;
        if (h.includes(valName)) valIdx = index;
    });

    // 万が一ヘッダーが見つからない場合は、0番目と1番目と仮定
    if (keyIdx === -1) keyIdx = 0;
    if (valIdx === -1) valIdx = 1;

    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue; // 空行スキップ
        const row = lines[i].split(',');
        if (row.length < 2) continue;

        const key = row[keyIdx];
        const val = parseInt(row[valIdx], 10);

        // Mapに登録 (例: "三" => 3)
        if (key && !isNaN(val)) {
            mapStore.set(key, val);
        }
    }
}

// ボタンイベントの設定
document.getElementById('btn-calc').addEventListener('click', calculateAll);
document.getElementById('btn-clear').addEventListener('click', clearAll);

// ==========================================
// 追加機能: データの追加とダウンロード
// ==========================================

// 1. 漢字追加ボタン
document.getElementById('btn-add-kanji').addEventListener('click', () => {
    const kanjiVal = document.getElementById('new-kanji').value.trim();
    const kakuVal = parseInt(document.getElementById('new-kaku').value, 10);

    if (!kanjiVal || isNaN(kakuVal)) {
        alert("漢字と、画数(数字)を正しく入力してください。");
        return;
    }

    // メモリ上の辞書に追加
    kanjiMap.set(kanjiVal, kakuVal);

    alert(`登録しました！\n「${kanjiVal}」 = ${kakuVal}画\n\n※まだファイルには保存されていません。\n作業の最後に「最新データを保存」ボタンを押してください。`);

    // 入力欄をクリアしてフォーカスを戻す
    document.getElementById('new-kanji').value = "";
    document.getElementById('new-kaku').value = "";
    document.getElementById('kanmoji').focus();
});

// 2. CSVダウンロードボタン
document.getElementById('btn-download-csv').addEventListener('click', () => {
    // Mapの中身をCSVテキストに変換
    // ヘッダー
    let csvContent = "kanji,kaku\n";

    // Mapデータをループして追加
    kanjiMap.forEach((value, key) => {
        csvContent += `${key},${value}\n`;
    });

    // 文字化け対策（BOM付きUTF-8にする）
    const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
    const blob = new Blob([bom, csvContent], { type: 'text/csv' });

    // ダウンロードリンクを生成してクリック
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "kakusu.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});


// ==========================================
// 計算ロジック (変更なし)
// ==========================================

function calculateAll() {
    // 1. 漢字計算
    const kanjiInput = document.getElementById('kanmoji').value;
    const kanjiResult = calculateString(kanjiInput, kanjiMap);

    // 未登録文字のチェック
    checkMissingKanji(kanjiInput, kanjiResult);

    document.getElementById('kanKakusu').textContent = formatResult(kanjiResult);

    // 2. 音霊計算 (4つの入力欄)
    const otoInputs = document.querySelectorAll('.oto-input');
    otoInputs.forEach(input => {
        const targetId = input.dataset.target;
        const result = calculateString(input.value, ototamaMap);
        document.getElementById(targetId).textContent = formatResult(result);
    });
}

function calculateString(str, dictMap) {
    if (!str) return null;

    const chars = Array.from(str);
    let total = 0;
    let formulas = [];
    let missing = [];

    chars.forEach(char => {
        if (dictMap.has(char)) {
            const val = dictMap.get(char);
            total += val;
            formulas.push(val);
        } else {
            // 辞書にない文字
            formulas.push("?");
            missing.push(char);
        }
    });

    if (formulas.length === 0) return null;

    // 未登録文字がある場合は計算不能とする
    if (missing.length > 0) {
        return {
            formula: formulas.join('+'),
            total: "不明",
            single: "?",
            missing: missing // 未登録リスト
        };
    }

    // 単数化計算
    const singleNum = total === 0 ? 0 : (total - 1) % 9 + 1;

    return {
        formula: formulas.join('+'),
        total: total,
        single: singleNum,
        missing: []
    };
}

function checkMissingKanji(inputStr, result) {
    if (result && result.missing.length > 0) {
        // 未登録がある場合、アラートはうっとうしいので、詳細欄に赤字で出すなどの処理推奨だが
        // ここでは簡易的にアラートせず、結果表示を「不明」にすることで気づかせる
        console.log("未登録漢字あり:", result.missing);
    }
}

function formatResult(res) {
    if (!res) return "-";
    if (res.missing.length > 0) {
        return `未登録の文字があります: ${res.missing.join(', ')}`;
    }
    return `${res.formula}=${res.total} [${res.single}]`;
}

function clearAll() {
    document.getElementById('calcForm').reset();
    document.querySelectorAll('.result-box').forEach(el => el.textContent = "-");
}