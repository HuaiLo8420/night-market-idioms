/**
 * 第 2 階段：成語故事屋模組
 * 顯示當日精選典故、出處、釋義、寓意與例句，並提供說書語音朗讀
 */
import { state } from "../state.js";
import { BASE_STORIES_MAP } from "../core/sheets.js";
import { speakText, stopSpeak } from "../core/utils.js";

/**
 * 掛載成語故事屋關卡
 * @param {HTMLElement} container 主舞台容器
 * @param {{ onNext: Function }} callbacks 切換至下一關的回呼函式
 * @returns {Function} unmount 清理函式
 */
export function mount(container, { onNext }) {
  const s = state.currentStoryItem || state.allStories[0] || BASE_STORIES_MAP["聞雞起舞"];
  let isSpeaking = false;

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span class="bg-amber-600/30 text-amber-300 border border-amber-500/40 px-3 py-1 rounded-full text-xs font-heavy">第 2 階段 ‧ 成語故事屋</span>
          <h3 class="text-xl font-heavy mt-1 text-slate-100 flex items-center gap-2">📜 夜市說書人 ‧ 聆聽成語經典典故</h3>
        </div>
        <button id="btnNextFromStory" class="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg flex items-center justify-center gap-2 text-sm transition">
          🎬 前往下一關 ➔
        </button>
      </div>

      <!-- 故事主展示區域 -->
      <div class="bg-gradient-to-b from-amber-950/40 to-slate-900 border-2 border-amber-500/50 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl">
        <div class="bg-slate-950/70 border border-amber-500/30 rounded-xl p-6 sm:p-8 space-y-6 text-left">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <span class="text-xs bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/30 font-heavy">📅 精選典故（${s.date || "今日"}）</span>
              <h2 class="text-3xl sm:text-4xl font-heavy text-amber-400 gold-glow tracking-widest mt-2">${s.idiom}</h2>
              <div class="text-xs text-amber-200/80 mt-1 font-normal">【出處】：${s.source || "經典典故古籍"}</div>
            </div>
            <button id="storyTTSBtn" class="px-5 py-2.5 bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/50 rounded-xl font-heavy text-sm flex items-center gap-2 transition self-start sm:self-auto">
              🔊 聆聽說書朗讀
            </button>
          </div>

          <!-- 釋義 -->
          <div class="bg-slate-900/80 p-4 rounded-lg border-l-4 border-amber-500">
            <span class="text-xs font-heavy text-amber-400">【成語釋義】：</span>
            <p class="text-sm sm:text-base text-slate-100 mt-1 leading-relaxed">${s.meaning || "掌握精髓，領會深意。"}</p>
          </div>

          <!-- 故事正文 -->
          <div class="space-y-3">
            <span class="text-sm font-heavy text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded">【典故由來故事】：</span>
            <div class="text-base sm:text-lg text-slate-200 leading-loose tracking-wide bg-amber-950/20 p-5 rounded-xl border border-amber-900/40">${s.story || "典故故事記載於史冊..."}</div>
          </div>

          <!-- 寓意與啟示 -->
          <div class="bg-emerald-950/30 border border-emerald-500/30 p-4 rounded-xl">
            <span class="text-xs font-heavy text-emerald-400">🌱【寓意與啟示】：</span>
            <p class="text-sm text-slate-200 mt-1 leading-relaxed">${s.moral || "由古鑑今，砥礪品德與心志。"}</p>
          </div>

          <!-- 例句 -->
          <div class="bg-sky-950/20 border border-sky-500/30 p-4 rounded-xl">
            <span class="text-xs font-heavy text-sky-400">【實用生活例句】：</span>
            <p class="text-sm text-slate-200 mt-1 leading-relaxed">${s.example || "運用於日常生活中，表達更為生動精闢。"}</p>
          </div>
        </div>
      </div>
    </div>
  `;

  const ttsBtn = container.querySelector("#storyTTSBtn");
  ttsBtn.addEventListener("click", () => {
    if (isSpeaking) {
      stopSpeak();
      isSpeaking = false;
      ttsBtn.textContent = "🔊 聆聽說書朗讀";
    } else {
      const fullTxt = `${s.idiom}。出處：${s.source}。成語釋義：${s.meaning}。故事由來：${s.story}。寓意與啟示：${s.moral}`;
      speakText(fullTxt);
      isSpeaking = true;
      ttsBtn.textContent = "⏹️ 停止說書朗讀";
    }
  });

  container.querySelector("#btnNextFromStory").addEventListener("click", onNext);

  return function unmount() {
    stopSpeak();
  };
}