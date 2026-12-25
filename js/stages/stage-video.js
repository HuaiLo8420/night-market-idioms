/**
 * 第 3 階段：每日故事影片專區模組
 * 透過 YouTube 內嵌播放器呈現成語動畫短片，並提供直達備用連結
 */
import { state } from "../state.js";
import { BASE_STORIES_MAP } from "../core/sheets.js";
import { extractYouTubeEmbedUrl } from "../core/utils.js";

/**
 * 掛載影片關卡
 * @param {HTMLElement} container 主舞台容器
 * @param {{ onNext: Function }} callbacks 切換至下一關的回呼函式
 * @returns {Function} unmount 清理函式（離開關卡時清空 iframe 停止播放）
 */
export function mount(container, { onNext }) {
  const s = state.currentStoryItem || state.allStories[0] || BASE_STORIES_MAP["聞雞起舞"];
  const rawUrl = s.youtube || "";
  const embedUrl = extractYouTubeEmbedUrl(rawUrl);

  const match = embedUrl.match(/embed\/([a-zA-Z0-9_-]+)/);
  const directUrl = match ? `https://www.youtube.com/watch?v=${match[1]}` : rawUrl;

  container.innerHTML = `
    <div class="space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span class="bg-rose-600/30 text-rose-300 border border-rose-500/40 px-3 py-1 rounded-full text-xs font-heavy">第 3 階段 ‧ 故事影片</span>
          <h3 class="text-xl font-heavy mt-1 text-slate-100 flex items-center gap-2">🎬 成語動畫影院 ‧ 觀賞成語典故短片</h3>
        </div>
        <button id="btnNextFromVideo" class="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg flex items-center justify-center gap-2 text-sm transition">
          🎈 前往下一關 ➔
        </button>
      </div>

      <!-- 影音劇院區域 -->
      <div class="bg-gradient-to-b from-slate-900 to-slate-950 border-2 border-rose-500/40 rounded-2xl p-6 sm:p-8 space-y-5 shadow-2xl">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4 text-left">
          <div>
            <span class="text-xs bg-rose-500/20 text-rose-300 px-2.5 py-1 rounded-full border border-rose-500/30 font-heavy">🎬 典故影音（${s.date || "今日"}）</span>
            <h2 class="text-3xl sm:text-4xl font-heavy text-rose-400 gold-glow tracking-widest mt-2">${s.idiom}</h2>
            <div class="text-xs text-slate-400 mt-1">📺 試算表影音專區（典故出處：${s.source || "經典古籍"}）</div>
          </div>
          <div class="text-xs text-slate-400 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700 self-start sm:self-auto">
            💡 點擊下方影片直接在網頁中播放
          </div>
        </div>

        <!-- 16:9 響應式播放器 -->
        <div class="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-slate-700 bg-black shadow-2xl">
          <iframe
            id="standaloneVideoFrame"
            class="absolute inset-0 w-full h-full"
            src="${embedUrl}"
            title="成語故事動畫影片"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen>
          </iframe>
        </div>

        ${
          directUrl
            ? `
          <div class="flex flex-col items-center gap-2 pt-1">
            <a href="${directUrl}" target="_blank" rel="noopener noreferrer" class="text-xs text-amber-300 hover:text-amber-200 bg-slate-800/90 border border-amber-500/40 px-4 py-2 rounded-xl flex items-center gap-1.5 transition shadow">
              <span>📺 若影片無法在內嵌中播放，請點此直接前往 YouTube 觀看 ➔</span>
            </a>
            <div class="text-xs text-slate-300 bg-slate-950/80 border border-slate-800 px-3.5 py-2 rounded-lg break-all select-text">
              🔗 YouTube 影片網址：<a href="${directUrl}" target="_blank" rel="noopener noreferrer" class="text-sky-400 hover:underline">${directUrl}</a>
            </div>
          </div>
        `
            : ""
        }

        <div class="bg-slate-900/80 p-4 rounded-xl border border-slate-800 text-left text-xs sm:text-sm text-slate-300 leading-relaxed">
          <span class="text-amber-400 font-heavy">【小貼士】：</span>看完生動的成語動畫短片，印象更深刻！準備好就可以進入下一關，挑戰夜市遊戲囉！
        </div>
      </div>
    </div>
  `;

  container.querySelector("#btnNextFromVideo").addEventListener("click", onNext);

  return function unmount() {
    const vFrame = container.querySelector("#standaloneVideoFrame");
    if (vFrame) vFrame.src = "";
  };
}