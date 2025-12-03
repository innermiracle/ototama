// ▼▼▼ 明日、ここにGASのURLを貼り付けてください ▼▼▼
const GAS_API_URL = "https://script.google.com/macros/s/AKfycbyrovn6hPLtaMTumJRfMfim8Jar8PMwvEF8STj4zBn3gD0y_J3u0ulBPsOGjkwvvHKI1w/exec";
// ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲

let kanjiMap = new Map();
let ototamaMap = new Map();

// 起動時: GASからデータを取得する
window.addEventListener('DOMContentLoaded', async () => {
    try {
        console.log("サーバーからデータを取得中...");

        // 並列で2つのデータを取得（高速化）
        await Promise.all([
            fetchDataFromGas('kakusu', kanjiMap),
            fetchDataFromGas('ototama', ototamaMap)
        ]);

        console.log("データ読み込み完了");
    } catch (error) {
        console.error(error);
        alert("データの読み込みに失敗しました。\nインターネット接続を確認してください。\n(GASのURLが正しいか確認してください)");
    }
});

// GASからデータを取得してMapに入れる関数
async function fetchDataFromGas(type, mapStore) {
    const response = await fetch(`${GAS_API_URL}?type=${type}`);
    const data = await response.json();

    data.forEach(row => {
        const key = row[0];
        const val = Number(row[1]);
        if (key && !isNaN(val)) {
            mapStore.set(key, val);
        }
    });
}

// ボタンイベント
document.getElementById('btn-calc').addEventListener('click', calculateAll);
document.getElementById('btn-clear').addEventListener('click', clearAll);

// ---------------------------------------------------
// 新機能: 漢字登録 (GASへ送信)
// ---------------------------------------------------
document.getElementById('btn-add-kanji').addEventListener('click', async () => {
    const kanjiVal = document.getElementById('new-kanji').value.trim();
    const kakuVal = parseInt(document.getElementById('new-kaku').value, 10);
    const btn = document.getElementById('btn-add-kanji');

    if (!kanjiVal || isNaN(kakuVal)) {
        alert("漢字と画数を入力してください。");
        return;
    }

    btn.disabled = true;
    btn.textContent = "送信中...";

    try {
        // 1. 画面(メモリ)に即反映
        kanjiMap.set(kanjiVal, kakuVal);

        // 2. GASへ送信
        const payload = { kanji: kanjiVal, kaku: kakuVal };

        await fetch(GAS_API_URL, {
            method: 'POST',
            headers: { "Content-Type": "text/plain" }, // ← ★この1行を追加！★
            body: JSON.stringify(payload)
        });

        alert(`「${kanjiVal}」をサーバーに登録しました！\n次回からは自動で読み込まれます。`);

        document.getElementById('new-kanji').value = "";
        document.getElementById('new-kaku').value = "";
        document.getElementById('kanmoji').focus();

    } catch (err) {
        console.error(err);
        alert("登録に失敗しましたが、この画面では一時的に使えます。");
    } finally {
        btn.disabled = false;
        btn.textContent = "追加送信";
    }
});

// ---------------------------------------------------
// 計算ロジック (変更なし)
// ---------------------------------------------------
function calculateAll() {
    const kanjiInput = document.getElementById('kanmoji').value;
    const kanjiResult = calculateString(kanjiInput, kanjiMap);
    checkMissingKanji(kanjiInput, kanjiResult);
    document.getElementById('kanKakusu').textContent = formatResult(kanjiResult);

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
            formulas.push("?");
            missing.push(char);
        }
    });

    if (formulas.length === 0) return null;
    if (missing.length > 0) {
        return { formula: formulas.join('+'), total: "不明", single: "?", missing: missing };
    }
    const singleNum = total === 0 ? 0 : (total - 1) % 9 + 1;
    return { formula: formulas.join('+'), total: total, single: singleNum, missing: [] };
}

function checkMissingKanji(inputStr, result) {
    if (result && result.missing.length > 0) {
        console.log("未登録:", result.missing);
    }
}

function formatResult(res) {
    if (!res) return "-";
    if (res.missing.length > 0) return `未登録あり: ${res.missing.join(', ')}`;
    return `${res.formula}=${res.total} [${res.single}]`;
}

function clearAll() {
    document.getElementById('calcForm').reset();
    document.querySelectorAll('.result-box').forEach(el => el.textContent = "-");
}