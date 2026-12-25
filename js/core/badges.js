/**
 * 徽章模組：定義 30 種成就徽章、檢查解鎖條件與渲染徽章牆彈窗
 */
import { state } from "../state.js";
import { playBeep } from "./utils.js";

export const ALL_30_BADGES = [
  { id: "b_first_step", icon: "🌟", title: "初入夜市", desc: "完成首次成語闖關挑戰", cat: "出勤" },
  { id: "b_week_5_days", icon: "🔥", title: "每週勤奮達人", desc: "單週累計學習達 5 天", cat: "出勤" },
  { id: "b_weekend_warrior", icon: "🎖️", title: "週末戰士", desc: "在週六或週日完成學習闖關", cat: "出勤" },
  { id: "b_streak_7_days", icon: "👑", title: "完美全勤王", desc: "連續 7 天不間斷學習成語", cat: "出勤" },
  { id: "b_night_owl", icon: "🌙", title: "夜市貓頭鷹", desc: "在晚上 8 點後完成學習挑戰", cat: "出勤" },
  { id: "b_early_bird", icon: "☀️", title: "聞雞晨讀", desc: "在早上 9 點前完成學習挑戰", cat: "出勤" },

  { id: "b_first_perfect", icon: "⚡", title: "一鳴驚人", desc: "首次在例句測驗中奪得 100 分", cat: "測驗" },
  { id: "b_week_3_perfect", icon: "🎯", title: "每週神準達人", desc: "單週累計 3 天拿下測驗 100 分", cat: "測驗" },
  { id: "b_perfect_5_times", icon: "🏆", title: "滿分常客", desc: "累計獲得 5 次測驗 100 分", cat: "測驗" },
  { id: "b_perfect_10_times", icon: "💯", title: "考場常勝將軍", desc: "累計獲得 10 次測驗 100 分", cat: "測驗" },
  { id: "b_comeback_win", icon: "🛡️", title: "百折不撓", desc: "測驗未滿分但依然完成闖關", cat: "測驗" },
  { id: "b_quiz_streak_3", icon: "🎪", title: "連中三元", desc: "連續 3 輪測驗皆獲得 100 分滿分", cat: "測驗" },

  { id: "b_master_5", icon: "🌱", title: "成語萌芽", desc: "累積熟練掌握 5 則成語", cat: "詞彙" },
  { id: "b_master_10", icon: "📘", title: "初窺門徑", desc: "累積熟練掌握 10 則成語", cat: "詞彙" },
  { id: "b_master_20", icon: "📚", title: "博學多才", desc: "累積熟練掌握 20 則成語", cat: "詞彙" },
  { id: "b_master_30", icon: "🎓", title: "才高八斗", desc: "累積熟練掌握 30 則成語", cat: "詞彙" },
  { id: "b_master_50", icon: "🏛️", title: "成語大學士", desc: "累積熟練掌握 50 則成語", cat: "詞彙" },
  { id: "b_master_80", icon: "🌌", title: "經天緯地", desc: "累積熟練掌握 80 則以上成語", cat: "詞彙" },

  { id: "b_balloon_clean", icon: "🏹", title: "彈弓百發百中", desc: "射氣球關卡 5 題全數一擊命中", cat: "技巧" },
  { id: "b_speed_quiz", icon: "⚡", title: "思如湧泉", desc: "在例句填空測驗中答對所有題目", cat: "技巧" },
  { id: "b_review_done", icon: "📖", title: "溫故知新", desc: "主動選擇複習當日成語並通關", cat: "技巧" },
  { id: "b_flawless_run", icon: "👑", title: "零失誤制霸", desc: "射氣球、撈魚到測驗全程滿分通關", cat: "技巧" },

  { id: "b_balloon_sniper", icon: "🎈", title: "彈弓神射手", desc: "完成手拉彈弓射氣球 5 題挑戰", cat: "遊戲" },
  { id: "b_fish_master", icon: "🐟", title: "撈金魚高手", desc: "完成水池撈金魚 5 隻打撈任務", cat: "遊戲" },
  { id: "b_balloon_30", icon: "🎯", title: "百步穿楊", desc: "累計射破 30 顆成語氣球", cat: "遊戲" },
  { id: "b_fish_30", icon: "🌊", title: "捕魚大宗師", desc: "累計從水池中打撈 30 隻金魚", cat: "遊戲" },

  { id: "b_extra_round_1", icon: "🚀", title: "求知若渴", desc: "單日內自主加碼挑戰 2 輪以上", cat: "榮譽" },
  { id: "b_extra_round_3", icon: "🌋", title: "超越自我", desc: "單日內自主加碼挑戰 4 輪以上", cat: "榮譽" },
  { id: "b_frenzy_learner", icon: "💫", title: "夜市狂熱者", desc: "單日挑戰成語數量達 20 則以上", cat: "榮譽" },
  { id: "b_legend_master", icon: "💎", title: "夜市至尊傳奇", desc: "累計解鎖 25 枚以上成就徽章", cat: "榮譽" },

  // 新增第 31 ~ 40 枚榮譽徽章
  { id: "b_lunch_learner", icon: "🍱", title: "午間學霸", desc: "在中午 11 點至下午 2 點完成學習挑戰", cat: "出勤" },
  { id: "b_afternoon_tea", icon: "🧋", title: "夜市早鳥逛街", desc: "在下午 5 點至晚上 8 點完成學習挑戰", cat: "出勤" },
  { id: "b_perfect_20_times", icon: "🎖️", title: "常勝大將軍", desc: "累計獲得 20 次測驗 100 分", cat: "測驗" },
  { id: "b_master_100", icon: "🏯", title: "成語百寶箱", desc: "累積熟練掌握 100 則成語", cat: "詞彙" },
  { id: "b_master_150", icon: "🐉", title: "詞海蛟龍", desc: "累積熟練掌握 150 則成語", cat: "詞彙" },
  { id: "b_fish_clean", icon: "✨", title: "金魚零失誤", desc: "撈金魚關卡 5 隻全數一次撈起", cat: "技巧" },
  { id: "b_quiz_retry_win", icon: "🔧", title: "知錯能改", desc: "測驗中透過訂正成功全數答對通關", cat: "技巧" },
  { id: "b_total_rounds_10", icon: "🎡", title: "夜市常客", desc: "累計完成 10 輪成語闖關挑戰", cat: "榮譽" },
  { id: "b_total_rounds_30", icon: "🏮", title: "夜市攤主", desc: "累計完成 30 輪成語闖關挑戰", cat: "榮譽" },
  { id: "b_all_collector", icon: "👑", title: "大滿貫傳奇", desc: "累計解鎖 35 枚以上成就徽章", cat: "榮譽" }
];

/**
 * 結算時檢查並解鎖新徽章，回傳本次「新獲得」的徽章清單
 */
export function checkBadgesUnlock(stats) {
  if (!state.currentUser) return [];

  const prevBadges = new Set(state.currentUser.badges || []);
  const badges = new Set(prevBadges);
  const count = (state.currentUser.learned || []).length;
  const hour = new Date().getHours();
  const dayOfWeek = new Date().getDay();
  const {
    quizScore,
    balloonMisses,
    fishMisses,
    balloonCompleted,
    fishCompleted,
    isReviewRun,
    quizAnswers
  } = state.roundStats;

  badges.add("b_first_step");
  if ((stats.weekDaysSet || []).length >= 5) badges.add("b_week_5_days");
  if (dayOfWeek === 0 || dayOfWeek === 6) badges.add("b_weekend_warrior");
  if (hour >= 20) badges.add("b_night_owl");
  if (hour < 9) badges.add("b_early_bird");
  if (hour >= 11 && hour < 14) badges.add("b_lunch_learner");
  if (hour >= 17 && hour < 20) badges.add("b_afternoon_tea");

  if (quizScore === 100) {
    badges.add("b_first_perfect");
    if ((stats.weekPerfectSet || []).length >= 3) badges.add("b_week_3_perfect");
    if (stats.perfectCount >= 5) badges.add("b_perfect_5_times");
    if (stats.perfectCount >= 10) badges.add("b_perfect_10_times");
    if (stats.perfectCount >= 20) badges.add("b_perfect_20_times");
  } else {
    badges.add("b_comeback_win");
  }

  if (count >= 5) badges.add("b_master_5");
  if (count >= 10) badges.add("b_master_10");
  if (count >= 20) badges.add("b_master_20");
  if (count >= 30) badges.add("b_master_30");
  if (count >= 50) badges.add("b_master_50");
  if (count >= 80) badges.add("b_master_80");
  if (count >= 100) badges.add("b_master_100");
  if (count >= 150) badges.add("b_master_150");

  // 必須真的完成該遊戲關卡，才會判定對應的遊戲與零失誤徽章
  if (balloonCompleted) {
    badges.add("b_balloon_sniper");
    if (balloonMisses === 0) badges.add("b_balloon_clean");
  }
  if (fishCompleted) {
    badges.add("b_fish_master");
    if (fishMisses === 0) badges.add("b_fish_clean");
  }

  if (quizScore === 100) badges.add("b_speed_quiz");
  if (isReviewRun) badges.add("b_review_done");
  if (
    Array.isArray(quizAnswers) &&
    quizAnswers.length >= 5 &&
    quizAnswers.every(a => a.isCorrect) &&
    quizAnswers.some(a => a.retries > 0)
  ) {
    badges.add("b_quiz_retry_win");
  }
  if (balloonCompleted && fishCompleted && quizScore === 100 && balloonMisses === 0 && fishMisses === 0) {
    badges.add("b_flawless_run");
  }

  if (stats.totalRounds >= 2) badges.add("b_extra_round_1");
  if (stats.totalRounds >= 4) badges.add("b_extra_round_3");
  if (stats.totalRounds >= 10) badges.add("b_total_rounds_10");
  if (stats.totalRounds >= 30) badges.add("b_total_rounds_30");
  if (badges.size >= 25) badges.add("b_legend_master");
  if (badges.size >= 35) badges.add("b_all_collector");

  state.currentUser.badges = Array.from(badges);

  // 篩選出本次新解鎖的徽章詳細資料，供動畫通知使用
  const newlyUnlockedIds = Array.from(badges).filter(id => !prevBadges.has(id));
  return ALL_30_BADGES.filter(b => newlyUnlockedIds.includes(b.id));
}

/**
 * 播放獲得新徽章的慶祝動畫與勝利音效
 * @param {Array<{id: string, icon: string, title: string, desc: string, cat: string}>} newBadges
 */
export function showBadgeUnlockAnimation(newBadges = []) {
  if (!Array.isArray(newBadges) || newBadges.length === 0) return;

  // 播放四音階慶祝音效（Do - Mi - Sol - 高音Do）
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    setTimeout(() => playBeep(freq, "triangle", 0.22), idx * 110);
  });

  // 移除可能殘留的舊動畫視窗
  const existing = document.getElementById("badgeUnlockOverlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "badgeUnlockOverlay";
  overlay.className =
    "fixed inset-0 bg-black/85 backdrop-blur-md z-[60] flex items-center justify-center p-4 overflow-hidden";

  // 動態產生 24 片噴發彩帶粒子
  const confettiColors = ["#fbbf24", "#f43f5e", "#38bdf8", "#34d399", "#a855f7", "#fde047"];
  const confettiHtml = Array.from({ length: 24 })
    .map((_, i) => {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() * 0.25 - 0.12);
      const dist = 110 + Math.random() * 140;
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist);
      const rot = Math.round(Math.random() * 360);
      const color = confettiColors[i % confettiColors.length];
      const delay = (Math.random() * 0.15).toFixed(2);
      return `<span class="badge-confetti" style="--tx:${tx}px;--ty:${ty}px;--rot:${rot}deg;background:${color};animation-delay:${delay}s;"></span>`;
    })
    .join("");

  // 繪製本次新獲得的徽章卡片（支援單枚或多枚依序彈出）
  const cardsHtml = newBadges
    .map(
      (b, idx) => `
      <div class="badge-pop-item bg-gradient-to-b from-amber-950/70 via-slate-900 to-slate-950 border-2 border-amber-400/80 rounded-2xl p-4 flex flex-col items-center text-center shadow-[0_0_24px_rgba(251,191,36,0.3)]" style="animation-delay:${idx * 120}ms;">
        <div class="w-16 h-16 rounded-full bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-200 border-2 border-amber-100 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(251,191,36,0.7)] mb-2.5">
          <span class="drop-shadow-md">${b.icon}</span>
        </div>
        <div class="text-sm font-heavy text-amber-300 tracking-wide">${b.title}</div>
        <div class="text-[11px] text-slate-300 mt-1 leading-relaxed font-normal">${b.desc}</div>
        <span class="mt-2 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-heavy">${b.cat}</span>
      </div>
    `
    )
    .join("");

  overlay.innerHTML = `
    <style>
      @keyframes badgeModalIn {
        0% { transform: scale(0.75) translateY(20px); opacity: 0; }
        70% { transform: scale(1.03) translateY(-4px); opacity: 1; }
        100% { transform: scale(1) translateY(0); opacity: 1; }
      }
      @keyframes badgePopItem {
        0% { transform: scale(0.4) rotate(-8deg); opacity: 0; }
        65% { transform: scale(1.08) rotate(2deg); opacity: 1; }
        100% { transform: scale(1) rotate(0deg); opacity: 1; }
      }
      @keyframes confettiBurst {
        0% { transform: translate(-50%, -50%) scale(1) rotate(0deg); opacity: 1; }
        100% { transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(0.3) rotate(var(--rot)); opacity: 0; }
      }
      .badge-modal-card {
        animation: badgeModalIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .badge-pop-item {
        opacity: 0;
        animation: badgePopItem 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }
      .badge-confetti {
        position: absolute;
        left: 50%;
        top: 38%;
        width: 10px;
        height: 10px;
        border-radius: 3px;
        pointer-events: none;
        animation: confettiBurst 1.1s ease-out forwards;
      }
    </style>

    <div class="badge-modal-card relative night-market-border bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-xl w-full max-h-[88vh] flex flex-col text-center shadow-2xl overflow-hidden">
      <!-- 噴發彩帶特效層 -->
      <div class="absolute inset-0 pointer-events-none overflow-hidden">${confettiHtml}</div>

      <div class="relative z-10 space-y-2 mb-5">
        <div class="inline-block bg-amber-500/20 text-amber-300 border border-amber-500/40 px-4 py-1 rounded-full text-xs font-heavy animate-pulse">
          ✨ 榮譽成就解鎖 ✨
        </div>
        <h3 class="text-2xl sm:text-3xl font-heavy text-amber-400 gold-glow">
          恭喜獲得 ${newBadges.length} 枚新徽章！
        </h3>
        <p class="text-xs sm:text-sm text-slate-300 font-normal">你的努力被夜市見證了，繼續加油收集全部 ${ALL_30_BADGES.length} 枚榮譽徽章吧！</p>
      </div>

      <div class="relative z-10 overflow-y-auto grid ${
        newBadges.length === 1 ? "grid-cols-1 max-w-xs mx-auto w-full" : "grid-cols-1 sm:grid-cols-2"
      } gap-3.5 py-2 px-1">
        ${cardsHtml}
      </div>

      <div class="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-3 mt-6 pt-4 border-t border-slate-800">
        <button id="btnViewAllBadges" class="w-full sm:w-auto px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40 font-heavy rounded-xl text-sm transition">
          🏅 查看全部徽章牆
        </button>
        <button id="btnClaimBadges" class="w-full sm:w-auto px-7 py-2.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg text-sm transition">
          🎉 太棒了！收下徽章
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const closeOverlay = () => overlay.remove();
  overlay.querySelector("#btnClaimBadges").addEventListener("click", closeOverlay);
  overlay.querySelector("#btnViewAllBadges").addEventListener("click", () => {
    closeOverlay();
    openBadgesModal();
  });
}

/**
 * 開啟並繪製 30 種榮譽徽章牆彈窗
 */
export function openBadgesModal() {
  if (!state.currentUser) return;
  const modal = document.getElementById("badgesModal");
  const grid = document.getElementById("badgesGrid");
  if (!modal || !grid) return;

  const unlockedSet = new Set(state.currentUser.badges || []);
  const stats = state.currentUser.stats || {};
  const weekDaysCount = (stats.weekDaysSet || []).length;
  const weekPerfectCount = (stats.weekPerfectSet || []).length;

  document.getElementById("weeklyDaysTxt").textContent = weekDaysCount;
  document.getElementById("weeklyPerfectTxt").textContent = weekPerfectCount;
  document.getElementById("badgeProgressCountBadge").textContent = `已解鎖 ${unlockedSet.size} / ${ALL_30_BADGES.length}`;

  const dayPct = Math.min(100, Math.round((weekDaysCount / 5) * 100));
  const perfPct = Math.min(100, Math.round((weekPerfectCount / 3) * 100));
  document.getElementById("weeklyDaysRing").setAttribute("stroke-dasharray", `${dayPct}, 100`);
  document.getElementById("weeklyPerfectRing").setAttribute("stroke-dasharray", `${perfPct}, 100`);

  grid.innerHTML = "";
  ALL_30_BADGES.forEach(b => {
    const isUnlocked = unlockedSet.has(b.id);
    const card = document.createElement("div");
    card.className = `relative rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 border ${
      isUnlocked
        ? 'bg-gradient-to-b from-amber-950/40 via-slate-900 to-slate-950 border-amber-500/60 shadow-[0_4px_16px_rgba(245,158,11,0.2)] hover:scale-105'
        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 opacity-80 hover:opacity-100'
    }`;

    card.innerHTML = `
      <div>
        <div class="w-14 h-14 rounded-full flex items-center justify-center text-2xl mb-3 relative shadow-inner mx-auto ${
          isUnlocked
            ? 'bg-gradient-to-tr from-amber-600 via-yellow-400 to-amber-200 border-2 border-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.5)]'
            : 'bg-slate-800/90 border-2 border-slate-700 text-slate-400'
        }">
          <span class="${isUnlocked ? 'drop-shadow-md transform hover:rotate-12 transition' : 'grayscale contrast-75'}">${b.icon}</span>
          ${
            isUnlocked
              ? '<span class="absolute -bottom-1 -right-1 text-[10px] bg-emerald-500 text-slate-950 px-1 rounded-full font-heavy shadow">✓</span>'
              : '<span class="absolute -bottom-1 -right-1 text-[10px] bg-slate-700 text-slate-300 px-1 rounded-full font-heavy">🔒</span>'
          }
        </div>
        <div class="text-left space-y-1">
          <div class="text-xs font-heavy ${isUnlocked ? 'text-amber-300' : 'text-slate-200'} tracking-wide line-clamp-1">${b.title}</div>
          <div class="text-[11px] ${isUnlocked ? 'text-amber-200/80' : 'text-slate-400'} font-normal leading-relaxed text-left">${b.desc}</div>
        </div>
      </div>
      <div class="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/80">
        <span class="text-[9px] px-1.5 py-0.5 rounded border ${
          isUnlocked ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-slate-800/80 border-slate-700 text-slate-500'
        } font-heavy">${b.cat}</span>
        <span class="text-[9px] font-heavy ${isUnlocked ? 'text-emerald-400' : 'text-slate-500'}">${isUnlocked ? '已獲得' : '未達成'}</span>
      </div>
    `;
    grid.appendChild(card);
  });

  modal.classList.remove("hidden");
}

/**
 * 關閉徽章牆彈窗
 */
export function closeBadgesModal() {
  const modal = document.getElementById("badgesModal");
  if (modal) modal.classList.add("hidden");
}