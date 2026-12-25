/**
 * 第 6 階段：例句填空實戰測驗模組
 * 依據上下文語境選出正確成語，並記錄本輪測驗得分與通過的成語
 */
import { state } from "../state.js";
import { playBeep, isValidIdiomName } from "../core/utils.js";

/**
 * 掛載例句測驗關卡
 * @param {HTMLElement} container 主舞台容器
 * @param {{ onNext: Function, onGoToStage?: Function }} callbacks 切換關卡的回呼函式
 * @returns {Function} unmount 清理函式
 */
export function mount(container, { onNext, onGoToStage }) {
  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex items-center justify-between gap-2">
        <div>
          <span class="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-heavy">第 7 階段 ‧ 句子填空實戰</span>
          <h3 class="text-lg font-heavy text-slate-100 mt-1">📝 實戰演練！根據上下文語境選出最合適的成語</h3>
        </div>
        <span id="quizStepTxt" class="text-emerald-400 font-heavy text-sm bg-slate-800 px-3 py-1 rounded-full border border-emerald-500/30 shrink-0">第 1 / 5 題</span>
      </div>

      <div class="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
        <div class="text-sm text-slate-400 font-heavy">請閱讀以下句子，選出正確的成語填入括號中：</div>

        <div id="quizSentenceTxt" class="text-xl sm:text-2xl font-heavy text-slate-100 leading-loose tracking-wide bg-slate-800/80 p-6 rounded-xl border border-slate-700 text-left">
          題目載入中...
        </div>

        <div id="quizOptionsGrid" class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2"></div>
        <div id="quizFeedbackBox" class="hidden p-4 rounded-xl text-left font-heavy text-base transition"></div>
      </div>
    </div>
  `;

  let isActive = true;
  let currentIndex = 0;
  let wrongCount = 0; // 記錄目前這一題的答錯次數

  // 進入測驗時歸零本輪測驗紀錄
  state.roundStats.quizScore = 0;
  state.roundStats.quizPassedIdioms = [];

  const stepTxt = container.querySelector("#quizStepTxt");
  const sentenceTxt = container.querySelector("#quizSentenceTxt");
  const optionsGrid = container.querySelector("#quizOptionsGrid");
  const feedbackBox = container.querySelector("#quizFeedbackBox");

  function loadQuestion() {
    if (!isActive) return;

    if (currentIndex >= state.dailyIdioms.length) {
      onNext();
      return;
    }

    const q = state.dailyIdioms[currentIndex];
    wrongCount = 0; // 切換新題目時重置答錯次數
    stepTxt.textContent = `第 ${currentIndex + 1} / ${state.dailyIdioms.length} 題`;

    // 優先使用試算表的挖空例句，否則自動將成語替換為括號
    const maskedSentence = q.blankExample
      ? q.blankExample
      : q.example.replace(new RegExp(q.idiom, "g"), "（　　　）");
    sentenceTxt.textContent = maskedSentence;

    feedbackBox.classList.add("hidden");
    optionsGrid.innerHTML = "";

    // 組合 1 個正解 + 3 個干擾項
    const options = [q.idiom];
    const others = state.allIdioms.filter(
      (it) => it.idiom !== q.idiom && isValidIdiomName(it.idiom)
    );
    while (options.length < 4 && others.length > 0) {
      const rand = others[Math.floor(Math.random() * others.length)].idiom;
      if (!options.includes(rand)) options.push(rand);
    }
    options.sort(() => 0.5 - Math.random());

    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className =
        "py-4 px-6 bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 hover:border-amber-400 text-lg font-heavy text-slate-100 rounded-xl transition text-left flex items-center justify-between";
      btn.innerHTML = `<span>${opt}</span><span class="text-xs text-slate-400">點選作答</span>`;
      btn.addEventListener("click", () => handleAnswer(opt, q, btn));
      optionsGrid.appendChild(btn);
    });
  }

  function handleAnswer(selected, q, btn) {
    const buttons = optionsGrid.querySelectorAll("button");
    const isCorrect = selected === q.idiom;

    if (isCorrect) {
      // 答對時鎖定全部選項並進入下一題
      buttons.forEach((b) => (b.disabled = true));
      playBeep(880, "sine", 0.2);
      btn.classList.replace("bg-slate-800", "bg-emerald-600");
      btn.classList.replace("border-slate-700", "border-emerald-400");

      state.roundStats.quizAnswers.push({ idiom: q.idiom, isCorrect: true, retries: wrongCount });
      state.roundStats.quizPassedIdioms.push(q.idiom);
      // 一次答對得 20 分，訂正後答對得 10 分（區分一次滿分與訂正通過）
      state.roundStats.quizScore += wrongCount === 0 ? 20 : 10;

      feedbackBox.className =
        "p-4 rounded-xl text-left font-heavy text-base bg-emerald-950/60 border border-emerald-500/50 text-emerald-300";
      feedbackBox.textContent =
        wrongCount === 0
          ? `✅ 答對了！成語【${q.idiom}】：${q.meaning}`
          : `✅ 訂正成功！成語【${q.idiom}】：${q.meaning}`;
      feedbackBox.classList.remove("hidden");

      setTimeout(() => {
        currentIndex++;
        loadQuestion();
      }, 1500);
      return;
    }

    // 答錯處理：累計該題答錯次數
    wrongCount++;
    playBeep(260, "sawtooth", 0.25);
    btn.classList.replace("bg-slate-800", "bg-rose-600");
    btn.classList.replace("border-slate-700", "border-rose-400");
    btn.classList.add("animate-shake", "opacity-60", "cursor-not-allowed");
    btn.disabled = true;

    const hintSpan = btn.querySelector("span:last-child");
    if (hintSpan) hintSpan.textContent = "已選過（錯誤）";

    if (wrongCount === 1) {
      // 第一次答錯：不公佈答案，保留其餘選項讓學生訂正一次
      feedbackBox.className =
        "p-4 rounded-xl text-left font-heavy text-base bg-amber-950/60 border border-amber-500/50 text-amber-300";
      feedbackBox.textContent =
        "⚠️ 哎呀，答錯囉！先不公佈答案，請再仔細讀一次句子，從剩下的選項中訂正一次看看！（剩餘 1 次機會）";
      feedbackBox.classList.remove("hidden");
    } else {
      // 第二次答錯：鎖定所有選項禁止繼續作答，引導重新學習
      buttons.forEach((b) => {
        b.disabled = true;
        b.classList.add("opacity-50", "cursor-not-allowed");
      });
      state.roundStats.quizAnswers.push({ idiom: q.idiom, isCorrect: false, retries: wrongCount });

      feedbackBox.className =
        "p-5 rounded-xl text-left font-heavy text-base bg-rose-950/70 border-2 border-rose-500/60 text-rose-200 space-y-4";
      feedbackBox.innerHTML = `
        <div>❌ 這題已經答錯 2 次囉！為了讓你把成語學得更紮實，本次測驗先暫停，請先重新學習一遍再回來挑戰測驗吧！</div>
        <button id="btnRestartLearning" class="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg text-sm transition">
          📖 回到第 1 關重新學習一遍 ➔
        </button>
      `;
      feedbackBox.classList.remove("hidden");

      const restartBtn = feedbackBox.querySelector("#btnRestartLearning");
      if (restartBtn) {
        restartBtn.addEventListener("click", () => {
          if (typeof onGoToStage === "function") {
            onGoToStage(0);
          }
        });
      }
    }
  }

  loadQuestion();

  return function unmount() {
    isActive = false;
  };
}