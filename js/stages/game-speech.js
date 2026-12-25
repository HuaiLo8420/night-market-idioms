/**
 * 第 6 階段：夜市大聲公 ‧ 成語叫賣王（語音辨識成語挑戰）
 * 核心特色：
 * 1. 看到釋義後，點擊大聲公口說唸出對應成語
 * 2. 內建四層語音容錯引擎：
 *    - 第一層：去除標點與空白，支援子字串比對（解決多講贅字）
 *    - 第二層：讀取 maxAlternatives = 5（比對前 5 個候選結果）
 *    - 第三層：透過 pinyin-pro 進行無聲調拼音與台灣常見模糊音（平捲舌、前後鼻音）比對，支援同音字與 75% 高相似度過關
 *    - 第四層：無麥克風、權限被拒或連續辨識失敗 2 次時，自動提供「鍵盤輸入作答」防卡關機制
 */
import { state } from "../state.js";
import { playBeep, speakText, stopSpeak } from "../core/utils.js";

// 動態快取 pinyin-pro 轉拼音函式（離線時自動降級，不影響關卡運作）
let cachedPinyinFn = null;
let pinyinLoadAttempted = false;

/**
 * 嘗試從 CDN 載入輕量級中文轉拼音函式庫 pinyin-pro
 */
async function ensurePinyinLoaded() {
  if (cachedPinyinFn) return cachedPinyinFn;
  if (pinyinLoadAttempted) return null;
  pinyinLoadAttempted = true;

  const cdnUrls = [
    "https://cdn.jsdelivr.net/npm/pinyin-pro@3.26.0/+esm",
    "https://esm.sh/pinyin-pro@3.26.0"
  ];

  for (const url of cdnUrls) {
    try {
      const mod = await import(url);
      if (mod && typeof mod.pinyin === "function") {
        cachedPinyinFn = mod.pinyin;
        return cachedPinyinFn;
      }
    } catch (_) {
      // 嘗試下一個備援 CDN
    }
  }
  return null;
}

/**
 * 台灣口音常見模糊音正規化
 * 將平捲舌（zh/ch/sh → z/c/s）與前後鼻音（eng/ing/ang → en/in/an）統一，降低小學生發音誤差
 */
function normalizeFuzzyPinyin(py) {
  if (!py) return "";
  return String(py)
    .toLowerCase()
    .trim()
    .replace(/^zh/, "z")
    .replace(/^ch/, "c")
    .replace(/^sh/, "s")
    .replace(/eng$/, "en")
    .replace(/ing$/, "in")
    .replace(/ang$/, "an")
    .replace(/ü/g, "v");
}

/**
 * 移除標點符號與空白，保留純文字
 */
function cleanText(str) {
  if (!str) return "";
  return String(str).replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "").trim();
}

/**
 * 僅擷取中文字元（供拼音比對使用）
 */
function extractChinese(str) {
  if (!str) return "";
  const matches = String(str).match(/[\u4e00-\u9fa5]/g);
  return matches ? matches.join("") : "";
}

/**
 * 四層語音辨識容錯比對引擎
 * @param {string[]} candidates 語音引擎回傳的前 N 個候選文字
 * @param {string} targetIdiom 正確成語
 * @param {Function|null} pinyinFn 轉拼音函式
 * @returns {{ matched: boolean, matchType: string, heard: string }}
 */
function evaluateSpeechMatch(candidates, targetIdiom, pinyinFn) {
  const cleanTarget = cleanText(targetIdiom);
  const validCandidates = (candidates || []).filter((c) => c && c.trim());
  const bestRaw = validCandidates[0] || "";

  // 第一層 + 第二層：前 5 候選清單去雜訊與子字串比對
  for (const raw of validCandidates) {
    const cleaned = cleanText(raw);
    if (cleaned.includes(cleanTarget)) {
      return { matched: true, matchType: "exact", heard: raw };
    }
  }

  // 第三層：無聲調拼音 + 台灣模糊音比對（解決同音異字與平捲舌誤差）
  if (pinyinFn) {
    const targetZh = extractChinese(cleanTarget);
    const targetPys = pinyinFn(targetZh, { toneType: "none", type: "array" }).map(normalizeFuzzyPinyin);
    const targetLen = targetPys.length;
    const targetJoined = targetPys.join(" ");

    if (targetLen > 0) {
      // 3a. 完整同音 / 模糊音子字串命中
      for (const raw of validCandidates) {
        const heardZh = extractChinese(raw);
        if (!heardZh) continue;
        const heardPys = pinyinFn(heardZh, { toneType: "none", type: "array" }).map(normalizeFuzzyPinyin);
        if (heardPys.join(" ").includes(targetJoined)) {
          return { matched: true, matchType: "phonetic", heard: raw };
        }
      }

      // 3b. 高相似度滑動視窗比對（例如四字成語命中 3 字以上，達 75% 相似度即寬鬆過關）
      const minMatchCount = Math.max(2, Math.ceil(targetLen * 0.75));
      for (const raw of validCandidates) {
        const heardZh = extractChinese(raw);
        if (heardZh.length < targetLen) continue;
        const heardPys = pinyinFn(heardZh, { toneType: "none", type: "array" }).map(normalizeFuzzyPinyin);

        for (let start = 0; start <= heardPys.length - targetLen; start++) {
          let hit = 0;
          for (let k = 0; k < targetLen; k++) {
            if (heardPys[start + k] === targetPys[k]) hit++;
          }
          if (hit >= minMatchCount) {
            return { matched: true, matchType: "fuzzy", heard: raw };
          }
        }
      }
    }
  } else {
    // 備援（若離線未載入拼音庫）：檢查中文字元重疊達 75% 以上
    const targetChars = Array.from(extractChinese(cleanTarget));
    const minChars = Math.max(2, Math.ceil(targetChars.length * 0.75));
    for (const raw of validCandidates) {
      const heardZh = extractChinese(raw);
      let hit = 0;
      targetChars.forEach((ch) => {
        if (heardZh.includes(ch)) hit++;
      });
      if (hit >= minChars) {
        return { matched: true, matchType: "fuzzy", heard: raw };
      }
    }
  }

  return { matched: false, matchType: "none", heard: bestRaw };
}

/**
 * 掛載夜市大聲公語音辨識關卡
 * @param {HTMLElement} container 主舞台容器
 * @param {{ onNext: Function }} callbacks 切換至下一關的回呼函式
 * @returns {Function} unmount 清理函式（離開關卡時自動關閉麥克風與計時器）
 */
export function mount(container, { onNext }) {
  const SpeechRecognitionAPI =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  container.innerHTML = `
    <style>
      @keyframes micPulseRing {
        0% { transform: scale(1); opacity: 0.75; }
        100% { transform: scale(1.65); opacity: 0; }
      }
      .mic-wave-ring {
        animation: micPulseRing 1.3s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      }
      @keyframes lanternPop {
        0% { transform: scale(0.8); }
        60% { transform: scale(1.12); }
        100% { transform: scale(1); }
      }
      .lantern-lit {
        animation: lanternPop 0.38s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }
    </style>

    <div class="space-y-5">
      <!-- 頂部標題列 -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30 px-3 py-1 rounded-full text-xs font-heavy">第 6 階段 ‧ 夜市大聲公</span>
          <h3 class="text-lg sm:text-xl font-heavy text-slate-100 mt-1">📢 成語叫賣王！看釋義大聲唸出對應的成語</h3>
        </div>
        <div class="flex items-center gap-2 self-start sm:self-auto">
          <span id="speechPinyinStatus" class="text-[11px] bg-slate-800 text-slate-400 border border-slate-700 px-2.5 py-1 rounded-full font-heavy">
            ⏳ 容錯引擎準備中...
          </span>
          <span id="speechStepTxt" class="text-amber-400 font-heavy text-sm bg-slate-800 px-3 py-1 rounded-full border border-amber-500/30 shrink-0">
            第 1 / 5 題
          </span>
        </div>
      </div>

      <!-- 主舞台卡片 -->
      <div class="night-market-border bg-gradient-to-b from-slate-900 via-slate-900 to-amber-950/30 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <!-- 題目釋義板 -->
        <div class="bg-slate-800/90 border-2 border-amber-500/40 rounded-xl p-5 text-left shadow-inner">
          <div class="text-xs text-amber-400 font-heavy mb-1.5 flex items-center justify-between">
            <span>【成語釋義題目】請大聲唸出代表這個意思的成語：</span>
            <button id="btnReadMeaning" class="text-xs bg-slate-700 hover:bg-slate-600 text-amber-300 px-2.5 py-1 rounded-lg border border-amber-500/30 transition">
              🔊 唸題目給我聽
            </button>
          </div>
          <div id="speechMeaningTxt" class="text-lg sm:text-xl font-heavy text-slate-100 leading-relaxed tracking-wide">
            題目載入中...
          </div>
        </div>

        <!-- 紅燈籠成語字格 -->
        <div class="flex flex-col items-center space-y-3">
          <div id="lanternSlots" class="flex items-center justify-center gap-2.5 sm:gap-4 flex-wrap"></div>
          <button id="btnHintChar" class="text-xs bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 px-3.5 py-1.5 rounded-full font-heavy transition flex items-center gap-1.5">
            <span>💡 偷看 1 個字提示</span>
            <span id="hintRemainTxt" class="text-[11px] text-amber-200/80">(剩餘 3 次)</span>
          </button>
        </div>

        <!-- 大聲公語音收音按鈕區 -->
        <div class="flex flex-col items-center justify-center py-2 space-y-4">
          <div class="relative flex items-center justify-center">
            <!-- 收音動態波紋（收音時顯示） -->
            <span id="micWave1" class="hidden absolute inset-0 rounded-full bg-rose-500/40 mic-wave-ring pointer-events-none"></span>
            <span id="micWave2" class="hidden absolute inset-0 rounded-full bg-amber-400/35 mic-wave-ring pointer-events-none" style="animation-delay: 0.45s;"></span>

            <button id="btnMicToggle" class="relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-rose-600 via-amber-500 to-yellow-400 hover:brightness-110 active:scale-95 text-slate-950 font-heavy shadow-[0_0_28px_rgba(245,158,11,0.45)] border-4 border-amber-200/90 flex flex-col items-center justify-center gap-1 transition">
              <span id="micBtnIcon" class="text-4xl sm:text-5xl drop-shadow">📢</span>
              <span id="micBtnLabel" class="text-xs sm:text-sm font-heavy tracking-wide">點我說話</span>
            </button>
          </div>

          <!-- 即時收音狀態與辨識結果顯示 -->
          <div class="w-full max-w-lg bg-slate-950/80 border border-slate-700 rounded-xl px-4 py-3 text-center space-y-1">
            <div id="speechStatusTxt" class="text-xs sm:text-sm text-amber-300 font-heavy">
              🎙️ 點一下上方大聲公，清楚唸出 4 字成語（說完會自動判斷）
            </div>
            <div id="speechHeardTxt" class="text-sm sm:text-base text-slate-300 font-normal min-h-[1.5rem]">
              等待收音中...
            </div>
          </div>

          <!-- 答對/答錯回饋訊息框 -->
          <div id="speechFeedbackBox" class="hidden w-full max-w-lg p-4 rounded-xl text-left font-heavy text-sm sm:text-base transition"></div>
        </div>

        <!-- 第四層防卡關：鍵盤輸入備用模式 -->
        <div class="border-t border-slate-800 pt-4 flex flex-col items-center space-y-3">
          <button id="btnToggleFallback" class="text-xs text-slate-400 hover:text-amber-300 underline transition">
            ⌨️ 沒麥克風或教室太吵？點此切換鍵盤輸入作答
          </button>

          <form id="fallbackForm" class="hidden w-full max-w-md flex items-center gap-2">
            <input
              type="text"
              id="fallbackInput"
              autocomplete="off"
              placeholder="請直接輸入成語..."
              class="flex-grow px-4 py-2.5 bg-slate-800 border-2 border-slate-700 focus:border-amber-400 rounded-xl text-white text-base font-heavy focus:outline-none"
            />
            <button type="submit" class="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow text-sm shrink-0 transition">
              送出
            </button>
          </form>
        </div>
      </div>
    </div>
  `;

  // 關卡私有狀態
  let isActive = true;
  let isListening = false;
  let isQuestionSolved = false;
  let currentIndex = 0;
  let revealedCount = 0;
  let failCountOnCurrent = 0;
  let recognition = null;
  let nextTimerId = null;

  // 隨機打亂今日 5 則成語作為口說題序
  const order = [...state.dailyIdioms].sort(() => 0.5 - Math.random());

  // 重置本關統計
  state.roundStats.speechCompleted = false;
  state.roundStats.speechHintUsed = 0;

  // 取得 DOM 元素
  const pinyinStatusEl = container.querySelector("#speechPinyinStatus");
  const stepTxt = container.querySelector("#speechStepTxt");
  const meaningTxt = container.querySelector("#speechMeaningTxt");
  const lanternSlots = container.querySelector("#lanternSlots");
  const btnHintChar = container.querySelector("#btnHintChar");
  const hintRemainTxt = container.querySelector("#hintRemainTxt");
  const btnReadMeaning = container.querySelector("#btnReadMeaning");
  const btnMicToggle = container.querySelector("#btnMicToggle");
  const micBtnIcon = container.querySelector("#micBtnIcon");
  const micBtnLabel = container.querySelector("#micBtnLabel");
  const micWave1 = container.querySelector("#micWave1");
  const micWave2 = container.querySelector("#micWave2");
  const speechStatusTxt = container.querySelector("#speechStatusTxt");
  const speechHeardTxt = container.querySelector("#speechHeardTxt");
  const feedbackBox = container.querySelector("#speechFeedbackBox");
  const btnToggleFallback = container.querySelector("#btnToggleFallback");
  const fallbackForm = container.querySelector("#fallbackForm");
  const fallbackInput = container.querySelector("#fallbackInput");

  // 背景載入 pinyin-pro 模糊音容錯引擎
  ensurePinyinLoaded().then((fn) => {
    if (!isActive) return;
    if (fn) {
      pinyinStatusEl.textContent = "✅ 台灣模糊音容錯已就緒";
      pinyinStatusEl.className =
        "text-[11px] bg-emerald-950/70 text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full font-heavy";
    } else {
      pinyinStatusEl.textContent = "⚡ 基礎語音容錯模式";
    }
  });

  // 切換收音按鈕視覺狀態
  function setListeningUI(active) {
    isListening = active;
    if (active) {
      micWave1.classList.remove("hidden");
      micWave2.classList.remove("hidden");
      btnMicToggle.classList.replace("from-rose-600", "from-emerald-500");
      btnMicToggle.classList.replace("via-amber-500", "via-teal-400");
      micBtnIcon.textContent = "🎙️";
      micBtnLabel.textContent = "聆聽中...";
      speechStatusTxt.textContent = "🎙️ 正在聆聽你的聲音，請大聲唸出成語...";
      speechStatusTxt.className = "text-xs sm:text-sm text-emerald-400 font-heavy animate-pulse";
    } else {
      micWave1.classList.add("hidden");
      micWave2.classList.add("hidden");
      btnMicToggle.classList.replace("from-emerald-500", "from-rose-600");
      btnMicToggle.classList.replace("via-teal-400", "via-amber-500");
      micBtnIcon.textContent = "📢";
      micBtnLabel.textContent = "點我說話";
      speechStatusTxt.className = "text-xs sm:text-sm text-amber-300 font-heavy";
    }
  }

  // 繪製紅燈籠成語字格
  function renderLanterns(idiom, showAll = false) {
    const chars = Array.from(idiom);
    lanternSlots.innerHTML = "";

    chars.forEach((ch, idx) => {
      const isRevealed = showAll || idx < revealedCount;
      const box = document.createElement("div");
      box.className = isRevealed
        ? "lantern-lit w-14 h-16 sm:w-16 sm:h-20 rounded-2xl bg-gradient-to-b from-rose-600 to-red-800 border-2 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.5)] flex items-center justify-center text-2xl sm:text-3xl font-heavy text-amber-200 gold-glow"
        : "w-14 h-16 sm:w-16 sm:h-20 rounded-2xl bg-slate-800/90 border-2 border-dashed border-amber-500/40 flex items-center justify-center text-2xl font-heavy text-slate-600";
      box.textContent = isRevealed ? ch : "？";
      lanternSlots.appendChild(box);
    });

    const maxHints = Math.max(0, chars.length - 1);
    const remain = Math.max(0, maxHints - revealedCount);
    hintRemainTxt.textContent = `(剩餘 ${remain} 次)`;
    btnHintChar.disabled = showAll || remain <= 0;
    if (btnHintChar.disabled) {
      btnHintChar.classList.add("opacity-40", "cursor-not-allowed");
    } else {
      btnHintChar.classList.remove("opacity-40", "cursor-not-allowed");
    }
  }

  // 安全停止目前的語音辨識
  function stopRecognition() {
    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      } catch (_) {}
      recognition = null;
    }
    setListeningUI(false);
  }

  // 顯示備用鍵盤輸入框
  function showFallbackInput(reasonText = "") {
    fallbackForm.classList.remove("hidden");
    if (reasonText) {
      speechStatusTxt.textContent = reasonText;
    }
  }

  // 答對處理
  function handleSuccess(target, matchType, heardText) {
    if (isQuestionSolved || !isActive) return;
    isQuestionSolved = true;
    stopRecognition();

    // 播放歡呼三連音
    playBeep(660, "sine", 0.14);
    setTimeout(() => playBeep(880, "sine", 0.16), 110);
    setTimeout(() => playBeep(1046, "triangle", 0.22), 220);

    renderLanterns(target.idiom, true);

    let msg = `🎉 太棒了！大聲叫賣成功！正確成語就是【${target.idiom}】！`;
    if (matchType === "phonetic" || matchType === "fuzzy") {
      msg = `🎉 發音很棒！過關囉！（系統聽成「${heardText}」，正確寫法是【${target.idiom}】）`;
    }

    feedbackBox.className =
      "w-full max-w-lg p-4 rounded-xl text-left font-heavy text-sm sm:text-base bg-emerald-950/70 border-2 border-emerald-400/60 text-emerald-300";
    feedbackBox.textContent = msg;
    feedbackBox.classList.remove("hidden");
    speechStatusTxt.textContent = "✅ 叫賣過關！準備進入下一題...";

    nextTimerId = setTimeout(() => {
      if (!isActive) return;
      currentIndex++;
      loadQuestion();
    }, 1700);
  }

  // 答錯處理（提供引導，連續失敗 2 次自動展開鍵盤防卡關）
  function handleMismatch(heardText) {
    if (isQuestionSolved || !isActive) return;
    failCountOnCurrent++;
    playBeep(240, "sawtooth", 0.22);

    feedbackBox.className =
      "w-full max-w-lg p-4 rounded-xl text-left font-heavy text-sm bg-amber-950/70 border border-amber-500/50 text-amber-200";
    feedbackBox.textContent = heardText
      ? `🤔 系統聽到「${heardText}」，好像還差一點點喔！可以再大聲唸一次，或點上方「💡 偷看提示」幫忙！`
      : `🤔 剛剛沒聽清楚喔！請靠近麥克風、放慢一點清楚唸出 4 字成語。`;
    feedbackBox.classList.remove("hidden");

    if (failCountOnCurrent >= 2) {
      showFallbackInput("💡 收音一直不順利嗎？已為你開啟下方鍵盤輸入模式，直接打字也能過關喔！");
    }
  }

  // 載入題目
  function loadQuestion() {
    if (!isActive) return;
    stopRecognition();

    if (currentIndex >= order.length) {
      state.roundStats.speechCompleted = true;
      playBeep(780, "triangle", 0.28);
      onNext();
      return;
    }

    const target = order[currentIndex];
    isQuestionSolved = false;
    revealedCount = 0;
    failCountOnCurrent = 0;

    stepTxt.textContent = `第 ${currentIndex + 1} / ${order.length} 題`;
    meaningTxt.textContent = target.meaning;
    speechHeardTxt.textContent = "等待收音中...";
    feedbackBox.classList.add("hidden");
    fallbackInput.value = "";

    renderLanterns(target.idiom, false);

    if (!SpeechRecognitionAPI) {
      btnMicToggle.disabled = true;
      btnMicToggle.classList.add("opacity-40", "cursor-not-allowed");
      showFallbackInput("⚠️ 此瀏覽器不支援語音辨識，已自動為你開啟鍵盤輸入模式！");
    } else {
      speechStatusTxt.textContent = "🎙️ 點一下上方大聲公，清楚唸出 4 字成語（說完會自動判斷）";
    }
  }

  // 啟動瀏覽器語音辨識
  function startListening() {
    if (!SpeechRecognitionAPI || isQuestionSolved || !isActive) return;
    stopSpeak(); // 開始收音前先停止題目朗讀，避免麥克風收到系統聲音
    stopRecognition();

    try {
      recognition = new SpeechRecognitionAPI();
      recognition.lang = "zh-TW";
      recognition.interimResults = true;
      recognition.maxAlternatives = 5; // 第二層：抓取前 5 個候選辨識結果
      recognition.continuous = false;

      let gotFinalResult = false;
      const target = order[currentIndex];

      recognition.onstart = () => {
        if (!isActive) return;
        playBeep(520, "sine", 0.08);
        setListeningUI(true);
        speechHeardTxt.textContent = "（請開始說話...）";
      };

      recognition.onresult = (event) => {
        if (!isActive || isQuestionSolved) return;
        const lastResult = event.results[event.results.length - 1];
        if (!lastResult) return;

        // 收集本次所有候選文字
        const candidates = [];
        for (let i = 0; i < lastResult.length; i++) {
          if (lastResult[i] && lastResult[i].transcript) {
            candidates.push(lastResult[i].transcript.trim());
          }
        }

        const topText = candidates[0] || "";
        speechHeardTxt.textContent = topText ? `系統聽到：「${topText}」` : "辨識中...";

        // 即時結果若已完全精準命中，立刻過關提升爽快感
        if (!lastResult.isFinal) {
          if (cleanText(topText).includes(cleanText(target.idiom))) {
            gotFinalResult = true;
            handleSuccess(target, "exact", topText);
          }
          return;
        }

        // 最終結果：啟動完整四層容錯引擎比對
        gotFinalResult = true;
        const result = evaluateSpeechMatch(candidates, target.idiom, cachedPinyinFn);
        if (result.matched) {
          handleSuccess(target, result.matchType, result.heard);
        } else {
          handleMismatch(result.heard);
        }
      };

      recognition.onerror = (event) => {
        if (!isActive) return;
        setListeningUI(false);
        const err = event.error;
        if (err === "not-allowed" || err === "service-not-allowed") {
          showFallbackInput("🔒 麥克風權限未開啟！請允許麥克風存取，或直接使用下方鍵盤輸入作答。");
        } else if (err === "no-speech") {
          speechStatusTxt.textContent = "🤫 剛剛沒有偵測到聲音喔，請點大聲公再試一次！";
        } else if (err === "network") {
          showFallbackInput("🌐 語音辨識連線不穩定，已為你開啟鍵盤輸入備用模式！");
        } else if (err !== "aborted") {
          handleMismatch("");
        }
      };

      recognition.onend = () => {
        if (!isActive) return;
        setListeningUI(false);
        if (!gotFinalResult && !isQuestionSolved && speechHeardTxt.textContent === "（請開始說話...）") {
          speechStatusTxt.textContent = "🎙️ 收音已結束，請再點一次大聲公重新說話！";
        }
      };

      recognition.start();
    } catch (e) {
      console.warn("啟動語音辨識失敗:", e);
      setListeningUI(false);
      showFallbackInput("⚠️ 無法啟動麥克風，已自動切換為鍵盤輸入模式！");
    }
  }

  // 綁定大聲公按鈕（點一下開始，再點一下停止）
  btnMicToggle.addEventListener("click", () => {
    if (isQuestionSolved) return;
    if (isListening) {
      stopRecognition();
      speechStatusTxt.textContent = "🎙️ 已停止收音，想再試一次請再點大聲公。";
    } else {
      startListening();
    }
  });

  // 綁定「唸題目給我聽」按鈕
  btnReadMeaning.addEventListener("click", () => {
    if (isListening) stopRecognition();
    const target = order[currentIndex];
    if (target) speakText(target.meaning, { rate: 1.0, pitch: 1.1 });
  });

  // 綁定「偷看 1 個字提示」按鈕
  btnHintChar.addEventListener("click", () => {
    if (isQuestionSolved) return;
    const target = order[currentIndex];
    const maxHints = Math.max(0, Array.from(target.idiom).length - 1);
    if (revealedCount < maxHints) {
      revealedCount++;
      state.roundStats.speechHintUsed = (state.roundStats.speechHintUsed || 0) + 1;
      playBeep(600, "sine", 0.1);
      renderLanterns(target.idiom, false);
    }
  });

  // 綁定切換鍵盤輸入模式
  btnToggleFallback.addEventListener("click", () => {
    fallbackForm.classList.toggle("hidden");
    if (!fallbackForm.classList.contains("hidden")) {
      fallbackInput.focus();
    }
  });

  // 綁定鍵盤備用表單送出（同樣支援同音容錯）
  fallbackForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (isQuestionSolved) return;
    const val = fallbackInput.value.trim();
    if (!val) return;

    const target = order[currentIndex];
    speechHeardTxt.textContent = `鍵盤輸入：「${val}」`;
    const result = evaluateSpeechMatch([val], target.idiom, cachedPinyinFn);
    if (result.matched) {
      handleSuccess(target, result.matchType, val);
    } else {
      handleMismatch(val);
      fallbackInput.select();
    }
  });

  // 開始第一題
  loadQuestion();

  // 離開關卡時確實關閉麥克風、朗讀與計時器
  return function unmount() {
    isActive = false;
    stopRecognition();
    stopSpeak();
    if (nextTimerId) clearTimeout(nextTimerId);
  };
}