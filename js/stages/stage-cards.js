/**
 * 第 1 階段：成語字卡自學模組
 * 負責繪製可 3D 翻面的 5 張成語字卡，並支援語音朗讀成語、釋義與例句
 */
import { state } from "../state.js";
import { playBeep, speakText, stopSpeak } from "../core/utils.js";

/**
 * 掛載字卡關卡至主舞台
 * @param {HTMLElement} container 主舞台容器 (#stageContainer)
 * @param {{ onNext: Function }} callbacks 切換至下一關的回呼函式
 * @returns {Function} unmount 清理函式（離開關卡時自動停止朗讀）
 */
export function mount(container, { onNext }) {
  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span class="bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-heavy">第 1 階段 ‧ 字卡自學</span>
          <h3 class="text-xl font-heavy mt-1 text-slate-100 flex items-center gap-2">📖 點擊卡片翻面學習解釋與例句</h3>
        </div>
        <button id="btnNextFromCards" class="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg flex items-center justify-center gap-2 text-sm transition">
          📜 前往下一關 ➔
        </button>
      </div>

      <!-- 5 張成語卡片網格 -->
      <div id="cardsGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2"></div>
    </div>
  `;

  container.querySelector("#btnNextFromCards").addEventListener("click", onNext);

  const grid = container.querySelector("#cardsGrid");
  state.dailyIdioms.forEach((item, index) => {
    const cardContainer = document.createElement("div");
    cardContainer.className = "perspective-1000 h-64 cursor-pointer";

    cardContainer.innerHTML = `
      <div class="card-inner relative w-full h-full transform-style-3d transition-transform duration-500 rounded-2xl border-2 border-amber-500/40 bg-slate-900 shadow-xl">
        <!-- 正面 -->
        <div class="absolute inset-0 w-full h-full backface-hidden p-6 flex flex-col justify-between items-center rounded-2xl bg-gradient-to-b from-slate-900 via-slate-900 to-amber-950/40">
          <div class="w-full flex justify-between items-center text-xs">
            <span class="bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30">#0${index + 1} 成語卡</span>
            <span class="text-amber-400">點擊翻面 🔄</span>
          </div>
          <div class="text-center my-auto">
            <div class="text-3xl sm:text-4xl font-heavy text-amber-400 gold-glow tracking-widest">${item.idiom}</div>
            <div class="text-xs text-slate-400 mt-2 font-normal">💡 點下方發音聽聽看</div>
          </div>
          <button class="btn-speak-front px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-heavy flex items-center gap-1">
            🔊 聽成語發音
          </button>
        </div>

        <!-- 背面 -->
        <div class="absolute inset-0 w-full h-full backface-hidden rotate-y-180 p-5 flex flex-col justify-between rounded-2xl bg-slate-950 border-2 border-amber-500 text-left overflow-y-auto">
          <div class="flex justify-between items-center pb-2 border-b border-slate-800">
            <span class="text-xl font-heavy text-amber-400">${item.idiom}</span>
            <button class="btn-speak-back text-xs bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/40">
              🔊 朗讀
            </button>
          </div>
          <div class="my-auto space-y-2 py-1">
            <div>
              <span class="text-[11px] font-heavy text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded">【成語釋義】</span>
              <p class="text-xs text-slate-200 mt-1 leading-relaxed">${item.meaning}</p>
            </div>
            <div>
              <span class="text-[11px] font-heavy text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded">【生活例句】</span>
              <p class="text-xs text-slate-300 mt-1 leading-relaxed">${item.example}</p>
            </div>
          </div>
          <div class="text-[10px] text-slate-500 text-center pt-1 border-t border-slate-900">再次點擊翻回正面</div>
        </div>
      </div>
    `;

    // 綁定正面與背面發音按鈕（阻止冒泡避免觸發翻卡）
    cardContainer.querySelector(".btn-speak-front").addEventListener("click", (e) => {
      e.stopPropagation();
      speakText(item.idiom);
    });

    cardContainer.querySelector(".btn-speak-back").addEventListener("click", (e) => {
      e.stopPropagation();
      speakText(`${item.idiom}。解釋：${item.meaning}`);
    });

    // 點擊卡片翻面
    cardContainer.addEventListener("click", () => {
      const inner = cardContainer.querySelector(".card-inner");
      inner.classList.toggle("rotate-y-180");
      playBeep(520, "sine", 0.1);
    });

    grid.appendChild(cardContainer);
  });

  // 離開關卡時自動停止語音朗讀
  return function unmount() {
    stopSpeak();
  };
}