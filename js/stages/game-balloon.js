/**
 * 第 4 階段：手拉彈弓射氣球遊戲模組
 * 支援實體手拉彈弓瞄準發射，以及直接點擊氣球自動發射（防呆模式）
 */
import { state } from "../state.js";
import { playBeep } from "../core/utils.js";

/**
 * 掛載射氣球關卡
 * @param {HTMLElement} container 主舞台容器
 * @param {{ onNext: Function }} callbacks 切換至下一關的回呼函式
 * @returns {Function} unmount 清理函式（離開關卡時終止飛行中的彈丸動畫）
 */
export function mount(container, { onNext }) {
  container.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-2">
        <div>
          <span class="bg-rose-500/20 text-rose-300 border border-rose-500/30 px-3 py-1 rounded-full text-xs font-heavy">第 4 階段 ‧ 彈弓射氣球</span>
          <h3 class="text-lg font-heavy text-slate-100 mt-1">🎯 瞄準！用手拉彈弓射破對應釋義的成語氣球</h3>
        </div>
        <span id="balloonStepTxt" class="text-amber-400 font-heavy text-sm bg-slate-800 px-3 py-1 rounded-full border border-amber-500/30 shrink-0">第 1 / 5 題</span>
      </div>

      <!-- 釋義提示題板 -->
      <div class="bg-slate-800 border-2 border-amber-500/50 rounded-xl p-4 text-left shadow-lg">
        <div class="text-xs text-amber-400 font-heavy mb-1">【成語意思題目】請找出代表此意思的成語：</div>
        <div id="balloonQuestionTxt" class="text-base sm:text-lg font-heavy text-slate-100 leading-relaxed tracking-wide">
          載入中...
        </div>
      </div>

      <!-- 射擊靶場 -->
      <div id="balloonRange" class="relative w-full h-[400px] bg-slate-950 rounded-2xl border-2 border-amber-600/40 overflow-hidden shadow-2xl flex flex-col justify-between items-center select-none touch-none">
        <div class="w-full h-3 bg-repeat-x border-b border-amber-600/50" style="background-image: repeating-linear-gradient(90deg, #b45309 0, #b45309 25px, #78350f 25px, #78350f 50px);"></div>

        <!-- 全場覆蓋專屬 SVG 瞄準虛線畫布 -->
        <svg id="aimCanvas" class="absolute inset-0 w-full h-full pointer-events-none z-50 overflow-visible">
          <line id="laserAimGlow" x1="0" y1="0" x2="0" y2="0" stroke="rgba(245, 158, 11, 0.45)" stroke-width="8" stroke-linecap="round" opacity="0"/>
          <line id="laserAimDashed" x1="0" y1="0" x2="0" y2="0" stroke="#fef08a" stroke-width="3.5" stroke-dasharray="8,6" stroke-linecap="round" opacity="0"/>
          <g id="aimReticle" opacity="0">
            <circle cx="0" cy="0" r="14" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-dasharray="4,4"/>
            <line x1="-18" y1="0" x2="18" y2="0" stroke="#fbbf24" stroke-width="2"/>
            <line x1="0" y1="-18" x2="0" y2="18" stroke="#fbbf24" stroke-width="2"/>
            <circle cx="0" cy="0" r="4" fill="#ef4444"/>
          </g>
        </svg>

        <!-- 氣球懸掛靶架 -->
        <div class="relative w-full flex-grow flex items-center justify-center px-4">
          <div class="absolute w-[94%] h-4 bg-amber-900 rounded-full border-t border-amber-600 shadow-lg bottom-14"></div>
          <div id="balloonRow" class="relative z-10 flex items-center justify-center gap-3 sm:gap-6 flex-wrap pb-14"></div>
        </div>

        <!-- 前景：實體夜市木製手拉彈弓互動區 -->
        <div class="relative w-full h-[150px] flex items-center justify-center pointer-events-none">
          <svg id="slingshotSvg" class="w-72 h-36 overflow-visible pointer-events-auto" viewBox="0 0 280 140">
            <path d="M 140 140 L 140 90 L 95 35 M 140 90 L 185 35" stroke="#78350f" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M 140 140 L 140 90 L 95 35 M 140 90 L 185 35" stroke="#b45309" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="95" cy="35" r="7" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>
            <circle cx="185" cy="35" r="7" fill="#f59e0b" stroke="#78350f" stroke-width="2"/>

            <line id="bandLeft" x1="95" y1="35" x2="140" y2="55" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>
            <line id="bandRight" x1="185" y1="35" x2="140" y2="55" stroke="#ef4444" stroke-width="5" stroke-linecap="round"/>

            <g id="pouchGroup" class="cursor-grab active:cursor-grabbing transition-transform duration-75">
              <rect x="125" y="45" width="30" height="20" rx="6" fill="#451a03" stroke="#b45309" stroke-width="2"/>
              <circle cx="140" cy="55" r="9" fill="#f59e0b" stroke="#fef08a" stroke-width="2"/>
              <circle cx="140" cy="55" r="42" fill="transparent" class="cursor-grab active:cursor-grabbing"/>
            </g>
          </svg>
        </div>

        <div class="text-xs text-amber-300/80 pb-2 px-2 text-center">
          🏹 操作技巧：按住下方彈弓皮兜<strong>往下拉扯放開</strong>，或<strong>直接點擊氣球</strong>即可發射彈丸射破氣球！
        </div>
      </div>
    </div>
  `;

  // 遊戲內部私有狀態（完全獨立，不會與其他遊戲衝突）
  let isActive = true;
  let currentIndex = 0;
  let isBulletFlying = false;
  const order = [...state.dailyIdioms].sort(() => 0.5 - Math.random());

  // 進入射氣球關卡時重置本關通關狀態
  state.roundStats.balloonCompleted = false;

  const rangeEl = container.querySelector("#balloonRange");
  const stepTxt = container.querySelector("#balloonStepTxt");
  const questionTxt = container.querySelector("#balloonQuestionTxt");
  const balloonRow = container.querySelector("#balloonRow");

  const balloonColors = [
    "bg-rose-500 border-rose-300",
    "bg-amber-500 border-amber-300",
    "bg-sky-500 border-sky-300",
    "bg-emerald-500 border-emerald-300",
    "bg-purple-500 border-purple-300"
  ];

  // 載入下一題氣球
  function loadQuestion() {
    if (!isActive) return;

    if (currentIndex >= order.length) {
      // 確實完成全部 5 題才標記為已通關
      state.roundStats.balloonCompleted = true;
      playBeep(650, "triangle", 0.25);
      onNext();
      return;
    }

    const currentTarget = order[currentIndex];
    stepTxt.textContent = `第 ${currentIndex + 1} / ${order.length} 題`;
    questionTxt.textContent = currentTarget.meaning;
    balloonRow.innerHTML = "";

    const shuffled = [...state.dailyIdioms].sort(() => 0.5 - Math.random());
    shuffled.forEach((item, idx) => {
      const wrap = document.createElement("div");
      wrap.className = "balloon-wrap flex flex-col items-center cursor-pointer transition transform hover:scale-105 active:scale-95";
      wrap.dataset.idiom = item.idiom;

      const colorClass = balloonColors[idx % balloonColors.length];
      wrap.innerHTML = `
        <div class="w-16 h-20 sm:w-20 sm:h-24 rounded-[50%] ${colorClass} border-2 flex items-center justify-center shadow-lg relative">
          <span class="text-white font-heavy text-xs sm:text-sm px-1 text-center select-none drop-shadow pointer-events-none">${item.idiom}</span>
          <div class="absolute -bottom-1 w-2.5 h-2.5 bg-amber-800 rotate-45 rounded-sm pointer-events-none"></div>
        </div>
        <div class="w-0.5 h-8 bg-amber-700/60 mt-0.5 pointer-events-none"></div>
      `;

      // 防呆模式：直接點擊氣球也能發射彈丸
      wrap.addEventListener("click", (e) => {
        e.stopPropagation();
        fireDirectlyAt(wrap, item.idiom);
      });

      balloonRow.appendChild(wrap);
    });
  }

  // 判定擊中結果
  function handleHit(idiom, balloonEl) {
    state.roundStats.balloonAttempts++;
    const currentTarget = order[currentIndex];

    if (idiom === currentTarget.idiom) {
      playBeep(880, "sine", 0.2);
      balloonEl.style.transform = "scale(1.4)";
      balloonEl.style.opacity = "0";
      setTimeout(() => {
        currentIndex++;
        loadQuestion();
      }, 400);
    } else {
      state.roundStats.balloonMisses++;
      playBeep(220, "sawtooth", 0.25);
      balloonEl.classList.add("animate-shake");
      setTimeout(() => balloonEl.classList.remove("animate-shake"), 400);
    }
  }

  // 直接點擊氣球時的追蹤彈丸
  function fireDirectlyAt(balloonEl, idiom) {
    if (isBulletFlying || !isActive) return;
    isBulletFlying = true;
    playBeep(640, "triangle", 0.15);

    const rangeRect = rangeEl.getBoundingClientRect();
    const balloonRect = balloonEl.getBoundingClientRect();

    const startX = rangeRect.width / 2;
    const startY = rangeRect.height - 70;
    const targetX = balloonRect.left - rangeRect.left + balloonRect.width / 2;
    const targetY = balloonRect.top - rangeRect.top + balloonRect.height / 2;

    const bullet = document.createElement("div");
    bullet.className = "absolute w-5 h-5 rounded-full bg-amber-400 border border-yellow-100 shadow-[0_0_12px_#fbbf24] z-40 pointer-events-none";
    bullet.style.left = `${startX - 10}px`;
    bullet.style.top = `${startY - 10}px`;
    rangeEl.appendChild(bullet);

    let curX = startX - 10;
    let curY = startY - 10;
    const dist = Math.hypot(targetX - startX, targetY - startY) || 1;
    const vx = ((targetX - startX) / dist) * 22;
    const vy = ((targetY - startY) / dist) * 22;

    function anim() {
      if (!isActive) {
        bullet.remove();
        return;
      }
      curX += vx;
      curY += vy;
      bullet.style.left = `${curX}px`;
      bullet.style.top = `${curY}px`;

      if (curY <= targetY + 15) {
        bullet.remove();
        isBulletFlying = false;
        handleHit(idiom, balloonEl);
      } else {
        requestAnimationFrame(anim);
      }
    }
    requestAnimationFrame(anim);
  }

  // 手拉彈弓放開時的自由飛行彈丸
  function launchFlyingBullet(dx, dy) {
    if (isBulletFlying || !isActive) return;
    isBulletFlying = true;
    playBeep(620, "triangle", 0.18);

    const rangeRect = rangeEl.getBoundingClientRect();
    const bullet = document.createElement("div");
    bullet.className = "absolute w-5 h-5 rounded-full bg-amber-400 border border-yellow-100 shadow-[0_0_12px_#fbbf24] z-40 pointer-events-none";

    let bulletX = rangeRect.width / 2 - 10;
    let bulletY = rangeRect.height - 70;
    bullet.style.left = `${bulletX}px`;
    bullet.style.top = `${bulletY}px`;
    rangeEl.appendChild(bullet);

    const vx = -dx * 0.22;
    const vy = -Math.max(14, Math.abs(dy) * 0.32);

    function step() {
      if (!isActive) {
        bullet.remove();
        return;
      }
      bulletX += vx;
      bulletY += vy;
      bullet.style.left = `${bulletX}px`;
      bullet.style.top = `${bulletY}px`;

      let hasHit = false;
      container.querySelectorAll(".balloon-wrap").forEach((wrap) => {
        if (hasHit) return;
        const rect = wrap.getBoundingClientRect();
        const localLeft = rect.left - rangeRect.left;
        const localTop = rect.top - rangeRect.top;
        const centerX = bulletX + 10;
        const centerY = bulletY + 10;

        if (
          centerX >= localLeft &&
          centerX <= localLeft + rect.width &&
          centerY >= localTop &&
          centerY <= localTop + rect.height
        ) {
          hasHit = true;
          handleHit(wrap.dataset.idiom, wrap);
        }
      });

      if (hasHit || bulletY < 10 || bulletX < -30 || bulletX > rangeRect.width + 30) {
        bullet.remove();
        isBulletFlying = false;
      } else {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }

  // 綁定彈弓拉扯與雷射瞄準線
  const pouch = container.querySelector("#pouchGroup");
  const bandLeft = container.querySelector("#bandLeft");
  const bandRight = container.querySelector("#bandRight");
  const laserGlow = container.querySelector("#laserAimGlow");
  const laserDashed = container.querySelector("#laserAimDashed");
  const aimReticle = container.querySelector("#aimReticle");
  const svg = container.querySelector("#slingshotSvg");

  let isDragging = false;
  const originX = 140;
  const originY = 55;
  let pullX = originX;
  let pullY = originY;

  pouch.onpointerdown = (e) => {
    if (isBulletFlying) return;
    isDragging = true;
    try {
      pouch.setPointerCapture(e.pointerId);
    } catch (_) {}
    playBeep(330, "sine", 0.08);
  };

  pouch.onpointermove = (e) => {
    if (!isDragging) return;
    const rect = svg.getBoundingClientRect();
    pullX = Math.max(70, Math.min(210, ((e.clientX - rect.left) / rect.width) * 280));
    pullY = Math.max(55, Math.min(135, ((e.clientY - rect.top) / rect.height) * 140));

    pouch.setAttribute("transform", `translate(${pullX - originX}, ${pullY - originY})`);
    bandLeft.setAttribute("x2", pullX);
    bandLeft.setAttribute("y2", pullY);
    bandRight.setAttribute("x2", pullX);
    bandRight.setAttribute("y2", pullY);

    const rangeRect = rangeEl.getBoundingClientRect();
    const startX = rangeRect.width / 2;
    const startY = rangeRect.height - 40;
    const targetX = startX - (pullX - originX) * 2.8;
    const targetY = 80 - (pullY - originY) * 0.4;

    [laserGlow, laserDashed].forEach((el) => {
      el.setAttribute("x1", startX);
      el.setAttribute("y1", startY);
      el.setAttribute("x2", targetX);
      el.setAttribute("y2", targetY);
    });

    laserGlow.setAttribute("opacity", "0.6");
    laserDashed.setAttribute("opacity", "1");
    aimReticle.setAttribute("opacity", "1");
    aimReticle.setAttribute("transform", `translate(${targetX}, ${targetY})`);
  };

  const fireSlingshot = (e) => {
    if (!isDragging) return;
    isDragging = false;
    try {
      pouch.releasePointerCapture(e.pointerId);
    } catch (_) {}

    const pullDistance = Math.hypot(pullX - originX, pullY - originY);

    pouch.setAttribute("transform", "translate(0,0)");
    bandLeft.setAttribute("x2", originX);
    bandLeft.setAttribute("y2", originY);
    bandRight.setAttribute("x2", originX);
    bandRight.setAttribute("y2", originY);

    laserGlow.setAttribute("opacity", "0");
    laserDashed.setAttribute("opacity", "0");
    aimReticle.setAttribute("opacity", "0");

    if (pullDistance >= 6) {
      launchFlyingBullet(pullX - originX, pullY - originY);
    }
  };

  pouch.onpointerup = fireSlingshot;
  pouch.onpointercancel = fireSlingshot;

  loadQuestion();

  return function unmount() {
    isActive = false;
  };
}