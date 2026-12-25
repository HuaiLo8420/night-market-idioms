/**
 * 第 5 階段：活水自主游動撈金魚模組
 * 繪製動態游動的 Q 版成語金魚，學生使用紙網游標打撈符合題目釋義的金魚
 */
import { state } from "../state.js";
import { playBeep } from "../core/utils.js";

/**
 * 掛載撈金魚關卡
 * @param {HTMLElement} container 主舞台容器
 * @param {{ onNext: Function }} callbacks 切換至下一關的回呼函式
 * @returns {Function} unmount 清理函式（離開關卡時自動取消動畫迴圈）
 */
export function mount(container, { onNext }) {
  container.innerHTML = `
    <style>
      #fishPond.realistic-poi-pond,
      #fishPond.realistic-poi-pond * {
        cursor: none !important;
      }
      @keyframes poiDipAnim {
        0% { transform: scale(1) rotate(0deg); }
        40% { transform: scale(0.86) rotate(-14deg) translateY(5px); }
        100% { transform: scale(1) rotate(0deg); }
      }
      .poi-dipping {
        animation: poiDipAnim 0.24s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @keyframes poiRippleExpand {
        0% { transform: translate(-50%, -50%) scale(0.25); opacity: 0.9; }
        100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
      }
      .poi-ripple {
        position: absolute;
        width: 56px;
        height: 56px;
        border-radius: 9999px;
        border: 2.5px solid rgba(186, 230, 253, 0.85);
        box-shadow: 0 0 10px rgba(56, 189, 248, 0.45);
        pointer-events: none;
        animation: poiRippleExpand 0.55s ease-out forwards;
      }
    </style>
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span class="bg-sky-500/20 text-sky-300 border border-sky-500/30 px-3 py-1 rounded-full text-xs font-heavy">第 5 階段 ‧ 夜市撈金魚</span>
          <h3 class="text-lg font-heavy text-slate-100 mt-1">🐟 下網！用紙網魚撈，撈起背負對應成語的金魚放進魚碗</h3>
        </div>
        <div class="flex items-center flex-wrap gap-2.5">
          <span id="fishGoalStepTxt" class="text-sky-300 font-heavy text-sm bg-slate-800 px-3 py-1 rounded-full border border-sky-500/30">目標 1 / 5</span>
          <div class="bg-rose-950/70 border border-rose-500/40 px-3 py-1 rounded-xl text-rose-200 font-heavy text-xs flex items-center gap-1.5 shadow">
            <span>🕸️ 紙網狀態:</span>
            <span id="netHealthTxt" class="text-sm tracking-widest">❤️❤️</span>
          </div>
        </div>
      </div>

      <div class="bg-slate-800 border-2 border-sky-500/50 rounded-xl p-4 text-left shadow-lg">
        <div class="text-xs text-sky-400 font-heavy mb-1">【目標成語解釋】請找出代表這句釋義的小金魚：</div>
        <div id="fishQuestionTxt" class="text-base sm:text-lg font-heavy text-slate-100 leading-relaxed tracking-wide">
          載入中...
        </div>
      </div>

      <!-- 主遊戲區：左側水池 + 右側收穫魚碗 -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch">
        <!-- 左側：夜市撈金魚水池 -->
        <div id="fishPond" class="md:col-span-3 water-pond realistic-poi-pond relative w-full h-[400px] rounded-2xl border-4 border-slate-700 overflow-hidden shadow-2xl">
          <div class="absolute top-4 left-6 text-3xl opacity-70 pointer-events-none">🌿</div>
          <div class="absolute bottom-6 right-8 text-4xl opacity-60 pointer-events-none">🌱</div>
          <div class="absolute top-1/2 left-4 text-2xl opacity-40 pointer-events-none">🫧</div>
          <div class="absolute top-8 right-20 text-2xl opacity-50 pointer-events-none">🍃</div>

          <!-- 活水金魚游動層 -->
          <div id="fishSwimLayer" class="absolute inset-0 pointer-events-auto"></div>

          <!-- 水波紋特效層 -->
          <div id="poiRippleLayer" class="absolute inset-0 pointer-events-none z-20 overflow-hidden"></div>

          <!-- 立體擬真夜市紙網魚撈（跟隨游標移動，並依耐用度呈現裂痕與破洞） -->
          <div id="customPoi" class="hidden pointer-events-none absolute top-0 left-0 z-30 will-change-transform" style="width: 112px; height: 112px; margin-left: -38px; margin-top: -38px;">
            <div id="customPoiInner" class="w-full h-full drop-shadow-[0_8px_10px_rgba(0,0,0,0.55)]">
              <svg viewBox="0 0 120 120" class="w-full h-full overflow-visible">
                <defs>
                  <!-- 紅色塑膠外框立體漸層 -->
                  <linearGradient id="poiRimGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#fb7185"/>
                    <stop offset="45%" stop-color="#e11d48"/>
                    <stop offset="100%" stop-color="#9f1239"/>
                  </linearGradient>
                  <!-- 半透明浸水宣紙膜漸層 -->
                  <radialGradient id="poiPaperGrad" cx="38%" cy="35%" r="65%">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.88"/>
                    <stop offset="65%" stop-color="#f1f5f9" stop-opacity="0.62"/>
                    <stop offset="100%" stop-color="#cbd5e1" stop-opacity="0.5"/>
                  </radialGradient>
                </defs>

                <!-- 握柄立體底層 -->
                <path d="M 62 62 L 106 106 C 111 111, 103 118, 97 112 L 56 68 Z" fill="url(#poiRimGrad)" stroke="#881337" stroke-width="1.5"/>
                <!-- 握柄高光與防滑刻紋 -->
                <line x1="68" y1="68" x2="100" y2="100" stroke="#fda4af" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
                <line x1="82" y1="88" x2="88" y2="82" stroke="#881337" stroke-width="1.5" opacity="0.6"/>
                <line x1="88" y1="94" x2="94" y2="88" stroke="#881337" stroke-width="1.5" opacity="0.6"/>
                <line x1="94" y1="100" x2="100" y2="94" stroke="#881337" stroke-width="1.5" opacity="0.6"/>

                <!-- 狀態 0 & 1：完整半透明宣紙膜 -->
                <g id="poiPaperIntact">
                  <circle cx="40" cy="40" r="30" fill="url(#poiPaperGrad)"/>
                  <!-- 細微紙張纖維紋理 -->
                  <path d="M 22 30 Q 40 24 58 32 M 18 44 Q 38 50 60 42 M 28 22 Q 36 40 30 58" stroke="#ffffff" stroke-width="0.9" fill="none" opacity="0.45"/>
                  <!-- 水面反光點 -->
                  <ellipse cx="30" cy="28" rx="9" ry="4.5" transform="rotate(-25 30 28)" fill="#ffffff" opacity="0.5"/>
                </g>

                <!-- 狀態 1（裝錯 1 次）：浸濕裂痕與小破口 -->
                <g id="poiCrack1" class="hidden">
                  <path d="M 32 24 L 40 36 L 35 44 L 47 54" stroke="#0c4a6e" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
                  <path d="M 40 36 L 51 33" stroke="#0c4a6e" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.75"/>
                  <polygon points="36,35 43,39 39,46 33,42" fill="#0369a1" opacity="0.7"/>
                </g>

                <!-- 狀態 2（裝錯 2 次）：整張紙破掉，只剩邊緣殘紙 -->
                <g id="poiTear2" class="hidden">
                  <path d="M 10 40 A 30 30 0 0 1 40 10 L 34 22 L 24 25 L 18 35 Z" fill="#f8fafc" opacity="0.75"/>
                  <path d="M 70 40 A 30 30 0 0 1 45 69 L 49 56 L 58 52 L 62 43 Z" fill="#f8fafc" opacity="0.75"/>
                  <path d="M 18 60 A 30 30 0 0 0 36 69 L 33 58 L 24 56 Z" fill="#e2e8f0" opacity="0.7"/>
                </g>

                <!-- 網框內圈陰影與紅色塑膠外框 -->
                <circle cx="40" cy="40" r="30" fill="none" stroke="rgba(15,23,42,0.22)" stroke-width="2.5"/>
                <circle cx="40" cy="40" r="32" fill="none" stroke="url(#poiRimGrad)" stroke-width="6"/>
                <!-- 外框頂部塑膠光澤 -->
                <path d="M 18 22 A 30 30 0 0 1 52 12" fill="none" stroke="#fecdd3" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
                <!-- 框與柄的連接處補強 -->
                <circle cx="62" cy="62" r="4.5" fill="#be123c" stroke="#fda4af" stroke-width="1"/>
              </svg>
            </div>
          </div>

          <!-- 裝錯 1 次時的警告提示條 -->
          <div id="fishWarnToast" class="hidden absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-amber-950/95 border-2 border-amber-400 text-amber-200 px-4 py-2 rounded-xl text-xs sm:text-sm font-heavy shadow-xl whitespace-nowrap">
            ⚠️ 裝錯金魚囉！紙網快破了，再錯 1 次就要重來喔！
          </div>

          <!-- 裝錯 2 次時的重來遮罩 -->
          <div id="fishRestartOverlay" class="hidden absolute inset-0 z-40 bg-slate-950/88 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div class="text-5xl animate-bounce">💥</div>
            <h4 class="text-2xl font-heavy text-rose-400">紙網破掉啦！</h4>
            <p class="text-sm text-slate-200 max-w-sm leading-relaxed font-normal">
              不小心裝錯 <strong class="text-rose-300">2 次</strong>金魚，魚碗裡的金魚通通游回水池囉！請換一張新紙網重新挑戰吧！
            </p>
            <button id="btnRestartFishGame" class="px-6 py-3 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg text-sm transition cursor-pointer">
              🔄 換新紙網重新開始
            </button>
          </div>
        </div>

        <!-- 右側：夜市收穫魚碗 -->
        <div class="md:col-span-1 bg-slate-900/90 border-2 border-amber-500/40 rounded-2xl p-4 flex flex-col justify-between shadow-2xl min-h-[220px] md:h-[400px]">
          <div class="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span class="text-amber-300 font-heavy text-sm flex items-center gap-1.5">
              <span>🥣</span>
              <span>收穫魚碗</span>
            </span>
            <span class="text-xs bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full font-heavy">
              <span id="capturedCountTxt">0</span> / 5 隻
            </span>
          </div>

          <!-- 裝水魚碗內層 -->
          <div class="relative flex-grow my-3 rounded-2xl border-4 border-amber-700/70 bg-gradient-to-b from-sky-900/60 via-sky-950/80 to-slate-950 shadow-[inset_0_0_24px_rgba(2,132,199,0.45)] p-3 overflow-y-auto flex flex-col justify-center">
            <div id="bowlEmptyHint" class="text-center text-xs text-sky-300/60 font-normal space-y-1">
              <div class="text-2xl opacity-60">🫧</div>
              <div>撈到的金魚會裝在這裡</div>
            </div>
            <div id="fishBowlList" class="hidden flex flex-wrap md:flex-col items-center justify-center gap-2"></div>
          </div>

          <div class="text-[11px] text-slate-400 text-center font-normal">
            小心別撈錯！錯 <span class="text-rose-400 font-heavy">2 次</span>會重來喔
          </div>
        </div>
      </div>

      <div class="text-xs text-sky-200/80 text-center font-normal">
        💡 游標移入水池將自動化為夜市紅圈紙網魚撈（Poi），點擊游動的金魚即可裝進旁邊的魚碗！
      </div>
    </div>
  `;

  const themes = [
    { body: "#f97316", fin: "#ea580c" },
    { body: "#ef4444", fin: "#b91c1c" },
    { body: "#ec4899", fin: "#db2777" },
    { body: "#eab308", fin: "#ca8a04" },
    { body: "#3b82f6", fin: "#2563eb" }
  ];

  let order = [];
  let targetIndex = 0;
  let caughtCount = 0;
  let wrongCount = 0;
  let fishList = [];
  let animFrameId = null;
  let warnTimerId = null;
  let isActive = true;
  let isLocked = false; // 防止過場動畫或重來遮罩期間重複點擊

  // 進入撈金魚關卡時重置本關通關狀態
  state.roundStats.fishCompleted = false;

  const pond = container.querySelector("#fishPond");
  const swimLayer = container.querySelector("#fishSwimLayer");
  const poiRippleLayer = container.querySelector("#poiRippleLayer");
  const customPoi = container.querySelector("#customPoi");
  const customPoiInner = container.querySelector("#customPoiInner");
  const poiPaperIntact = container.querySelector("#poiPaperIntact");
  const poiCrack1 = container.querySelector("#poiCrack1");
  const poiTear2 = container.querySelector("#poiTear2");
  const goalStepTxt = container.querySelector("#fishGoalStepTxt");
  const questionTxt = container.querySelector("#fishQuestionTxt");
  const netHealthTxt = container.querySelector("#netHealthTxt");
  const capturedTxt = container.querySelector("#capturedCountTxt");
  const bowlEmptyHint = container.querySelector("#bowlEmptyHint");
  const fishBowlList = container.querySelector("#fishBowlList");
  const warnToast = container.querySelector("#fishWarnToast");
  const restartOverlay = container.querySelector("#fishRestartOverlay");
  const btnRestartFishGame = container.querySelector("#btnRestartFishGame");

  // 更新紙網耐用度顯示（最多容錯 1 次，第 2 次破網重來，同步切換擬真紙網破損外觀）
  function updateNetHealthUI() {
    if (wrongCount === 0) {
      netHealthTxt.textContent = "❤️❤️";
      poiPaperIntact.classList.remove("hidden");
      poiCrack1.classList.add("hidden");
      poiTear2.classList.add("hidden");
    } else if (wrongCount === 1) {
      netHealthTxt.textContent = "❤️💔";
      poiPaperIntact.classList.remove("hidden");
      poiCrack1.classList.remove("hidden");
      poiTear2.classList.add("hidden");
    } else {
      netHealthTxt.textContent = "💔💔";
      poiPaperIntact.classList.add("hidden");
      poiCrack1.classList.add("hidden");
      poiTear2.classList.remove("hidden");
    }
  }

  // 在水池中產生紙網入水的水波紋
  function spawnPoiRipple(x, y) {
    const ripple = document.createElement("div");
    ripple.className = "poi-ripple";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    poiRippleLayer.appendChild(ripple);
    setTimeout(() => ripple.remove(), 580);
  }

  // 綁定水池內的擬真紙網跟隨與下水撈魚動畫
  let lastPointerX = 0;
  function moveCustomPoi(e) {
    const rect = pond.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const tilt = Math.max(-12, Math.min(12, (x - lastPointerX) * 0.9));
    lastPointerX = x;
    customPoi.classList.remove("hidden");
    customPoi.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg)`;
  }

  pond.addEventListener("pointerenter", moveCustomPoi);
  pond.addEventListener("pointermove", moveCustomPoi);
  pond.addEventListener("pointerleave", () => {
    customPoi.classList.add("hidden");
  });
  pond.addEventListener("pointerdown", (e) => {
    if (isLocked || !isActive) return;
    moveCustomPoi(e);
    const rect = pond.getBoundingClientRect();
    spawnPoiRipple(e.clientX - rect.left, e.clientY - rect.top);
    customPoiInner.classList.remove("poi-dipping");
    void customPoiInner.offsetWidth; // 強制重繪以重播動畫
    customPoiInner.classList.add("poi-dipping");
  });

  // 將撈到的金魚放進右側魚碗中顯示
  function addFishToBowl(item, theme) {
    bowlEmptyHint.classList.add("hidden");
    fishBowlList.classList.remove("hidden");

    const miniFish = document.createElement("div");
    miniFish.className =
      "w-full max-w-[160px] bg-sky-900/60 border border-sky-400/40 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 shadow animate-bounce";
    miniFish.style.animationIterationCount = "1";
    miniFish.innerHTML = `
      <svg class="w-10 h-6 shrink-0" viewBox="0 0 110 70">
        <path d="M 38 35 C 15 15, 5 25, 0 35 C 5 45, 15 55, 38 35 Z" fill="${theme.fin}" opacity="0.9"/>
        <ellipse cx="65" cy="35" rx="30" ry="18" fill="${theme.body}" />
        <circle cx="85" cy="30" r="5" fill="#ffffff" />
        <circle cx="86" cy="30" r="2.5" fill="#0f172a" />
      </svg>
      <span class="text-xs font-heavy text-amber-300 tracking-wide truncate">${item.idiom}</span>
    `;
    fishBowlList.appendChild(miniFish);
  }

  function loadQuestion() {
    if (!isActive) return;

    if (targetIndex >= order.length) {
      // 確實撈完全部 5 隻金魚才標記為已通關
      state.roundStats.fishCompleted = true;
      playBeep(700, "triangle", 0.25);
      onNext();
      return;
    }
    goalStepTxt.textContent = `目標 ${targetIndex + 1} / ${order.length}`;
    questionTxt.textContent = order[targetIndex].meaning;
  }

  // 初始化或重設整局撈金魚遊戲
  function startNewAttempt() {
    if (warnTimerId) {
      clearTimeout(warnTimerId);
      warnTimerId = null;
    }

    targetIndex = 0;
    caughtCount = 0;
    wrongCount = 0;
    isLocked = false;
    fishList = [];
    order = [...state.dailyIdioms].sort(() => 0.5 - Math.random());

    swimLayer.innerHTML = "";
    fishBowlList.innerHTML = "";
    fishBowlList.classList.add("hidden");
    bowlEmptyHint.classList.remove("hidden");
    warnToast.classList.add("hidden");
    restartOverlay.classList.add("hidden");

    capturedTxt.textContent = "0";
    updateNetHealthUI();

    const pondW = Math.max(240, pond.clientWidth - 120);
    const pondH = Math.max(200, pond.clientHeight - 85);

    // 生成適中速度自主游動的 5 隻金魚
    state.dailyIdioms.forEach((item, index) => {
      const theme = themes[index % themes.length];
      const fishEl = document.createElement("div");
      fishEl.className = "absolute cursor-pointer select-none transition-opacity duration-300";
      fishEl.style.width = "110px";
      fishEl.style.height = "70px";

      fishEl.innerHTML = `
        <div class="relative w-full h-full">
          <svg class="fish-svg w-full h-full transition-transform duration-150" viewBox="0 0 110 70">
            <path class="cute-tail-wiggle" d="M 38 35 C 15 15, 5 25, 0 35 C 5 45, 15 55, 38 35 Z" fill="${theme.fin}" opacity="0.85"/>
            <ellipse cx="65" cy="35" rx="30" ry="18" fill="${theme.body}" />
            <path class="cute-fin-wave" d="M 65 44 C 60 55, 75 58, 70 44 Z" fill="${theme.fin}" />
            <circle cx="85" cy="30" r="5" fill="#ffffff" />
            <circle cx="86" cy="30" r="2.5" fill="#0f172a" />
            <circle cx="87.5" cy="28.5" r="1" fill="#ffffff" />
          </svg>
          <div class="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-950/90 text-amber-300 border border-amber-500/50 px-2 py-0.5 rounded-full text-[11px] font-heavy whitespace-nowrap shadow pointer-events-none">
            ${item.idiom}
          </div>
        </div>
      `;

      const svgEl = fishEl.querySelector(".fish-svg");

      fishEl.addEventListener("click", (e) => {
        if (isLocked || !isActive) return;

        state.roundStats.fishAttempts++;
        const target = order[targetIndex];

        if (item.idiom === target.idiom) {
          isLocked = true;
          playBeep(780, "sine", 0.2);
          caughtCount++;
          capturedTxt.textContent = caughtCount;
          addFishToBowl(item, theme);

          fishEl.style.opacity = "0";
          fishEl.style.pointerEvents = "none";
          setTimeout(() => {
            if (!isActive) return;
            fishEl.remove();
            fishList = fishList.filter((f) => f.el !== fishEl);
            targetIndex++;
            isLocked = false;
            loadQuestion();
          }, 300);
        } else {
          // 裝錯金魚處理
          wrongCount++;
          state.roundStats.fishMisses++;
          updateNetHealthUI();
          playBeep(240, "sawtooth", 0.25);

          const drop = document.createElement("div");
          drop.className = "splash-drop absolute text-2xl pointer-events-none";
          drop.textContent = "💦";
          drop.style.left = `${e.offsetX}px`;
          drop.style.top = `${e.offsetY}px`;
          fishEl.appendChild(drop);
          setTimeout(() => drop.remove(), 500);

          if (wrongCount >= 2) {
            // 裝錯第 2 次：紙網破掉，鎖定並顯示重來畫面
            isLocked = true;
            warnToast.classList.add("hidden");
            setTimeout(() => playBeep(180, "sawtooth", 0.35), 140);
            restartOverlay.classList.remove("hidden");
          } else {
            // 裝錯第 1 次：跳出警告提示
            warnToast.classList.remove("hidden");
            if (warnTimerId) clearTimeout(warnTimerId);
            warnTimerId = setTimeout(() => {
              warnToast.classList.add("hidden");
            }, 2200);
          }
        }
      });

      swimLayer.appendChild(fishEl);
      // 適中且平穩的游動速度（水平 0.65~1.05，垂直 0.4~0.7）
      fishList.push({
        el: fishEl,
        svgEl,
        x: Math.random() * pondW + 15,
        y: Math.random() * pondH + 20,
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.65 + Math.random() * 0.4),
        vy: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.3)
      });
    });

    loadQuestion();
  }

  // 游動主迴圈
  function loop() {
    if (!isActive) return;

    const maxW = Math.max(120, pond.clientWidth - 115);
    const maxH = Math.max(100, pond.clientHeight - 75);

    fishList.forEach((f) => {
      f.x += f.vx;
      f.y += f.vy;

      if (f.x < 10 || f.x > maxW) {
        f.vx *= -1;
        f.x = Math.max(10, Math.min(maxW, f.x));
      }
      if (f.y < 15 || f.y > maxH) {
        f.vy *= -1;
        f.y = Math.max(15, Math.min(maxH, f.y));
      }

      // 僅移動外框位置，只翻轉魚身 SVG，確保成語標籤永遠正向好閱讀
      f.el.style.transform = `translate(${f.x}px, ${f.y}px)`;
      if (f.svgEl) {
        f.svgEl.style.transform = `scaleX(${f.vx < 0 ? -1 : 1})`;
      }
    });

    animFrameId = requestAnimationFrame(loop);
  }

  btnRestartFishGame.addEventListener("click", startNewAttempt);

  startNewAttempt();
  animFrameId = requestAnimationFrame(loop);

  return function unmount() {
    isActive = false;
    if (animFrameId) cancelAnimationFrame(animFrameId);
    if (warnTimerId) clearTimeout(warnTimerId);
  };
}