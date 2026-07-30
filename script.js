// DOM要素
const elIncome = document.getElementById('income');
const elExpenses = document.getElementById('expenses');
const elAvailableMoney = document.getElementById('available-money');
const boxAvailable = document.getElementById('available-box');
const warningLowBalance = document.getElementById('low-balance-warning');

// 目標関連DOM
const elSavingsGoal = document.getElementById('savings-goal');
const elCurrentSaved = document.getElementById('current-saved-amount');
const elProgressBarFill = document.getElementById('progress-bar-fill');
const elProgressPercent = document.getElementById('progress-percent');
const msgGoalAchieved = document.getElementById('goal-achieved-msg');

const elSpendAmount = document.getElementById('spend-amount');
const elSpendPurpose = document.getElementById('spend-purpose');
const btnCheckSpend = document.getElementById('check-spend-btn');

const areaConfirmation = document.getElementById('confirmation-area');
const elAfterBalance = document.getElementById('after-balance');
const boxWarning = document.getElementById('warning-message');
const elCountdown = document.getElementById('countdown-timer');
const btnConfirmSpend = document.getElementById('confirm-spend-btn');
const btnCancelSpend = document.getElementById('cancel-spend-btn');

const areaSaved = document.getElementById('saved-area');
const elSavedAmount = document.getElementById('saved-amount');

const listHistory = document.getElementById('history-list');
const btnResetData = document.getElementById('reset-data-btn');

// アプリのデータ (v4)
let appData = {
    version: 4,
    income: 0,
    livingExpenses: 0,
    savingsGoal: 0,
    history: []
};

// ギャンブルや遊びとみなすキーワード
const riskKeywords = [
    'パチンコ', 'スロット', '競馬', '競輪', '競艇', 'ボート', 'オートレース', 
    'ギャンブル', 'カジノ', '麻雀', '遊び', 'ゲーム', '課金', 'ガチャ', 
    '飲み', '酒', 'キャバ', 'ホスト', '風俗'
];

let countdownInterval = null;
let currentPendingSpend = 0;
let currentPendingPurpose = '';

// 初期化
function init() {
    loadData();
    updateUI();
    setupEventListeners();
}

// データの読み込み
function loadData() {
    const savedData = localStorage.getItem('stopperAppData');
    if (savedData) {
        const parsed = JSON.parse(savedData);
        // 古いバージョンからのマイグレーション
        if (parsed.version === 4) {
            appData = parsed;
        } else if (parsed.version === 3) {
            // v3 -> v4 への引き継ぎ
            appData.income = parsed.income || 0;
            appData.livingExpenses = parsed.livingExpenses || 0;
            appData.savingsGoal = 0;
            appData.history = parsed.history || [];
            saveData();
        } else {
            // v2以前のデータなら初期化
            saveData();
        }
    }
}

// データの保存
function saveData() {
    localStorage.setItem('stopperAppData', JSON.stringify(appData));
}

// 自由に使えるお金を計算
function calculateAvailableMoney() {
    const totalSpent = appData.history
        .filter(item => item.type === 'spent')
        .reduce((sum, item) => sum + item.amount, 0);
    
    return appData.income - appData.livingExpenses - totalSpent;
}

// 現在の節約総額を計算
function calculateTotalSaved() {
    return appData.history
        .filter(item => item.type === 'saved')
        .reduce((sum, item) => sum + item.amount, 0);
}

// UIの更新
function updateUI() {
    // フォームに反映 (フォーカスしていない時のみ)
    if (document.activeElement !== elIncome) { elIncome.value = appData.income || ''; }
    if (document.activeElement !== elExpenses) { elExpenses.value = appData.livingExpenses || ''; }
    if (document.activeElement !== elSavingsGoal) { elSavingsGoal.value = appData.savingsGoal || ''; }
    
    // 残金計算
    const available = calculateAvailableMoney();
    elAvailableMoney.textContent = available.toLocaleString();
    
    const isLow = appData.income > 0 && (available < 1000 || available < (appData.income * 0.1));
    if (isLow) {
        boxAvailable.classList.add('danger-mode');
        warningLowBalance.classList.remove('hidden');
    } else {
        boxAvailable.classList.remove('danger-mode');
        warningLowBalance.classList.add('hidden');
    }

    // 目標進捗の更新
    const totalSaved = calculateTotalSaved();
    elCurrentSaved.textContent = totalSaved.toLocaleString();
    
    let percent = 0;
    if (appData.savingsGoal > 0) {
        percent = Math.floor((totalSaved / appData.savingsGoal) * 100);
    }
    
    // 100%超え対応
    const barWidth = Math.min(percent, 100);
    elProgressBarFill.style.width = barWidth + '%';
    elProgressPercent.textContent = percent + '%';
    
    // 達成メッセージ表示
    if (appData.savingsGoal > 0 && totalSaved >= appData.savingsGoal) {
        msgGoalAchieved.classList.remove('hidden');
    } else {
        msgGoalAchieved.classList.add('hidden');
    }
    
    // 履歴の描画
    renderHistory();
}

// 履歴の描画
function renderHistory() {
    listHistory.innerHTML = '';
    
    if (appData.history.length === 0) {
        listHistory.innerHTML = '<li class="history-item"><span class="history-date">履歴はありません</span></li>';
        return;
    }
    
    const sortedHistory = [...appData.history].reverse();
    
    sortedHistory.forEach(item => {
        const li = document.createElement('li');
        li.className = 'history-item';
        
        const infoDiv = document.createElement('div');
        infoDiv.className = 'history-info';
        
        const purposeSpan = document.createElement('span');
        purposeSpan.className = 'history-purpose';
        purposeSpan.textContent = item.purpose;
        
        const dateSpan = document.createElement('span');
        dateSpan.className = 'history-date';
        dateSpan.textContent = new Date(item.date).toLocaleString('ja-JP');
        
        infoDiv.appendChild(purposeSpan);
        infoDiv.appendChild(dateSpan);
        
        const amountSpan = document.createElement('span');
        if (item.type === 'spent') {
            amountSpan.className = 'history-amount spent';
            amountSpan.textContent = `-${item.amount.toLocaleString()}円`;
        } else if (item.type === 'saved') {
            amountSpan.className = 'history-amount saved';
            amountSpan.textContent = `守った: +${item.amount.toLocaleString()}円`;
        }
        
        li.appendChild(infoDiv);
        li.appendChild(amountSpan);
        
        listHistory.appendChild(li);
    });
}

// 入力値の変更ハンドラ
function handleDataChange() {
    const incomeStr = elIncome.value;
    const expenseStr = elExpenses.value;
    const goalStr = elSavingsGoal.value;
    
    appData.income = incomeStr ? parseInt(incomeStr, 10) : 0;
    appData.livingExpenses = expenseStr ? parseInt(expenseStr, 10) : 0;
    appData.savingsGoal = goalStr ? parseInt(goalStr, 10) : 0;
    
    saveData();
    updateUI();
}

// 支出チェック処理
function checkSpend() {
    const amountStr = elSpendAmount.value;
    const purpose = elSpendPurpose.value.trim();
    
    if (!amountStr || isNaN(amountStr) || parseInt(amountStr, 10) <= 0) {
        alert('正しい金額を入力してください。');
        return;
    }
    if (!purpose) {
        alert('目的を入力してください。');
        return;
    }
    
    const amount = parseInt(amountStr, 10);
    const available = calculateAvailableMoney();
    
    if (amount > available) {
        if(!confirm('自由に使えるお金を超過しています！それでも支出を確認しますか？')) {
            return;
        }
    }
    
    currentPendingSpend = amount;
    currentPendingPurpose = purpose;
    
    areaSaved.classList.add('hidden');
    clearInterval(countdownInterval);
    btnConfirmSpend.disabled = false;
    
    const afterBalance = available - amount;
    elAfterBalance.textContent = afterBalance.toLocaleString();
    
    if (afterBalance < 1000 || (appData.income > 0 && afterBalance < (appData.income * 0.1))) {
        elAfterBalance.classList.add('low-balance');
    } else {
        elAfterBalance.classList.remove('low-balance');
    }
    
    const isRisky = riskKeywords.some(keyword => purpose.includes(keyword));
    
    areaConfirmation.classList.remove('hidden');
    areaConfirmation.scrollIntoView({ behavior: 'smooth' });
    
    if (isRisky) {
        boxWarning.classList.remove('hidden');
        startCountdown();
    } else {
        boxWarning.classList.add('hidden');
    }
}

function startCountdown() {
    let timeLeft = 10;
    elCountdown.textContent = timeLeft;
    btnConfirmSpend.disabled = true;
    btnConfirmSpend.textContent = `あと ${timeLeft}秒...`;
    
    countdownInterval = setInterval(() => {
        timeLeft--;
        elCountdown.textContent = timeLeft;
        btnConfirmSpend.textContent = `あと ${timeLeft}秒...`;
        
        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
            btnConfirmSpend.disabled = false;
            btnConfirmSpend.textContent = '使う';
        }
    }, 1000);
}

function confirmSpend() {
    appData.history.push({
        id: Date.now(),
        type: 'spent',
        purpose: currentPendingPurpose,
        amount: currentPendingSpend,
        date: new Date().toISOString()
    });
    
    saveData();
    updateUI();
    
    areaConfirmation.classList.add('hidden');
    elSpendAmount.value = '';
    elSpendPurpose.value = '';
    currentPendingSpend = 0;
    currentPendingPurpose = '';
    
    alert('支出を記録しました。');
}

function cancelSpend() {
    appData.history.push({
        id: Date.now(),
        type: 'saved',
        purpose: currentPendingPurpose + ' (我慢した)',
        amount: currentPendingSpend,
        date: new Date().toISOString()
    });
    
    saveData();
    updateUI();
    
    areaConfirmation.classList.add('hidden');
    areaSaved.classList.remove('hidden');
    elSavedAmount.textContent = currentPendingSpend.toLocaleString();
    
    elSpendAmount.value = '';
    elSpendPurpose.value = '';
    currentPendingSpend = 0;
    currentPendingPurpose = '';
    
    areaSaved.scrollIntoView({ behavior: 'smooth' });
}

function resetData() {
    if (confirm('本当にすべてのデータを削除しますか？この操作は元に戻せません。')) {
        appData = {
            version: 4,
            income: 0,
            livingExpenses: 0,
            savingsGoal: 0,
            history: []
        };
        saveData();
        updateUI();
        
        elSpendAmount.value = '';
        elSpendPurpose.value = '';
        areaConfirmation.classList.add('hidden');
        areaSaved.classList.add('hidden');
        
        alert('データをリセットしました。');
    }
}

function setupEventListeners() {
    elIncome.addEventListener('input', handleDataChange);
    elExpenses.addEventListener('input', handleDataChange);
    elSavingsGoal.addEventListener('input', handleDataChange);
    
    btnCheckSpend.addEventListener('click', checkSpend);
    btnConfirmSpend.addEventListener('click', confirmSpend);
    btnCancelSpend.addEventListener('click', cancelSpend);
    btnResetData.addEventListener('click', resetData);
}

// アプリケーション開始
init();
