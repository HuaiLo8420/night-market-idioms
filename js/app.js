/**
 * 大廳主控台模組 (app.js)
 * 負責：
 * 1. 綁定主外殼（index.html）所有按鈕與彈窗事件
 * 2. 依據 stages-config.js 動態產生導覽列並載入各關卡模組
 * 3. 處理結算成績、解鎖徽章並同步寫入 Firebase
 */
import { state, resetRoundStats } from "./state.js";
import { STAGES } from "./stages-config.js";
import {
  initAuthObserver,
  registerStudent,
  loginStudent,
  logoutStudent,
  saveStudentProgress
} from "./core/firebase.js";
import { loadGoogleSheets, prepareStageIdioms } from "./core/sheets.js";
import {
  ALL_30_BADGES,
  checkBadgesUnlock,
  showBadgeUnlockAnimation,
  openBadgesModal,
  closeBadgesModal
} from "./core/badges.js";
import { getTodayStrings, isValidIdiomName } from "./core/utils.js";

let currentUnmount = null;
let currentAuthMode = "login";
let stageLoadToken = 0; // 防止快速連點分頁時發生載入競態

// 完成後需要彈出詢問「是否進入下一關」的遊戲與測驗關卡 ID
const PROMPT_NEXT_STAGE_IDS = new Set(["balloon", "fish", "speech", "quiz"]);

/**
 * 關閉過關確認彈窗（若存在）
 */
function closeStageCompleteModal() {
  const existing = document.getElementById("stageCompleteOverlay");
  if (existing) existing.remove();
}

/**
 * 遊戲或測驗完成時，彈出過關確認視窗詢問學生是否進入下一關
 * @param {number} completedIndex 剛完成的關卡索引
 */
function showStageCompletePrompt(completedIndex) {
  cleanupCurrentStage();
  closeStageCompleteModal();

  const currentStage = STAGES[completedIndex];
  const nextStage = STAGES[completedIndex + 1] || null;
  const isLastStage = !nextStage;

  const overlay = document.createElement("div");
  overlay.id = "stageCompleteOverlay";
  overlay.className =
    "fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4";

  overlay.innerHTML = `
    <div class="night-market-border bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center space-y-5 shadow-2xl">
      <div class="text-5xl animate-bounce">${isLastStage ? "🏆" : "🎉"}</div>
      <div class="space-y-2">
        <div class="inline-block bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-3.5 py-1 rounded-full text-xs font-heavy">
          ✨ 關卡挑戰完成 ✨
        </div>
        <h3 class="text-2xl font-heavy text-amber-400 gold-glow">
          恭喜通過【${currentStage.label}】！
        </h3>
        <p class="text-sm text-slate-300 leading-relaxed font-normal">
          ${
            isLastStage
              ? "你已經完成所有測驗題目囉！準備好前往結算成績與領取榮譽徽章了嗎？"
              : `太厲害了！請問你現在要進入下一關 <strong class="text-amber-300">【${nextStage.label}】</strong> 嗎？`
          }
        </p>
      </div>

      <div class="space-y-3 pt-2">
        <button id="btnPromptGoNext" class="w-full py-3.5 bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-heavy rounded-xl shadow-lg transition text-sm sm:text-base">
          ${isLastStage ? "🏆 前往結算成績與領徽章 ➔" : `🚀 進入下一關：${nextStage.label} ➔`}
        </button>
        <div class="grid grid-cols-2 gap-2.5">
          <button id="btnPromptReplay" class="py-2.5 bg-slate-800 hover:bg-slate-700 text-amber-300 font-heavy rounded-xl border border-amber-500/30 transition text-xs sm:text-sm">
            🔄 再玩一次本關
          </button>
          <button id="btnPromptGoHome" class="py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-heavy rounded-xl border border-slate-600 transition text-xs sm:text-sm">
            🏠 先回首頁休息
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  overlay.querySelector("#btnPromptGoNext").addEventListener("click", () => {
    closeStageCompleteModal();
    switchStage(completedIndex + 1);
  });

  overlay.querySelector("#btnPromptReplay").addEventListener("click", () => {
    closeStageCompleteModal();
    switchStage(completedIndex);
  });

  overlay.querySelector("#btnPromptGoHome").addEventListener("click", () => {
    closeStageCompleteModal();
    goHome();
  });
}

/**
 * 更新頂部導覽列的學生資訊與徽章數量
 */
function updateUserBadgeUI() {
  const badge = document.getElementById("userBadge");
  if (!badge) return;

  if (state.currentUser) {
    badge.classList.remove("hidden");
    badge.classList.add("flex");
    document.getElementById("userNameTxt").textContent = state.currentUser.name;
    document.getElementById("userMasteredCount").textContent = `已掌握 ${state.currentUser.learned.length} 則`;
    document.getElementById("userBadgeCountTxt").textContent = `${(state.currentUser.badges || []).length}/${ALL_30_BADGES.length}`;
  } else {
    badge.classList.add("hidden");
    badge.classList.remove("flex");
  }
}

/**
 * 依據 STAGES 設定檔動態繪製關卡導覽列
 */
function renderStageNavbar(activeIndex) {
  const navbar = document.getElementById("stageNavbar");
  if (!navbar) return;

  // 自動依關卡總數調整導覽列排版，支援 7 關以上也能整齊置中不跑版
  navbar.className =
    "mb-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-center text-xs sm:text-sm font-heavy";

  navbar.innerHTML = "";
  STAGES.forEach((stage, idx) => {
    const btn = document.createElement("button");
    btn.textContent = stage.label;
    btn.className =
      idx === activeIndex
        ? "py-2.5 rounded-lg border border-amber-500 bg-amber-500/20 text-amber-300 font-heavy shadow"
        : "py-2.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-400 font-heavy transition hover:text-slate-200";
    btn.addEventListener("click", () => switchStage(idx));
    navbar.appendChild(btn);
  });
}

/**
 * 執行上一關卡的清理函式（停止朗讀、動畫或清空影片）
 */
function cleanupCurrentStage() {
  closeStageCompleteModal();
  if (typeof currentUnmount === "function") {
    try {
      currentUnmount();
    } catch (e) {
      console.warn("清理關卡資源時發生例外:", e);
    }
    currentUnmount = null;
  }
}

/**
 * 動態載入並切換至指定索引的關卡
 */
async function switchStage(index) {
  cleanupCurrentStage();

  // 全部關卡完成，進入結算畫面
  if (index >= STAGES.length) {
    await showFinalResult();
    return;
  }

  const myToken = ++stageLoadToken;
  state.currentStageIndex = index;

  document.getElementById("viewWelcome").classList.add("hidden");
  document.getElementById("viewResult").classList.add("hidden");
  document.getElementById("stageNavbar").classList.remove("hidden");

  const stageContainer = document.getElementById("stageContainer");
  stageContainer.classList.remove("hidden");
  stageContainer.innerHTML =
    '<div class="text-center py-16 text-amber-300 font-heavy animate-pulse">🏮 正在準備夜市攤位...</div>';

  renderStageNavbar(index);

  try {
    const mod = await STAGES[index].loader();
    // 若在載入期間使用者已切換到其他分頁或回首頁，直接中止掛載
    if (myToken !== stageLoadToken) return;

    currentUnmount = mod.mount(stageContainer, {
      onNext: () => {
        if (PROMPT_NEXT_STAGE_IDS.has(STAGES[index].id)) {
          showStageCompletePrompt(index);
        } else {
          switchStage(index + 1);
        }
      },
      onGoToStage: (targetIdx) => switchStage(targetIdx)
    });
  } catch (err) {
    console.error("載入關卡失敗:", err);
    stageContainer.innerHTML = `
      <div class="bg-rose-950/50 border border-rose-500/50 rounded-2xl p-6 text-center space-y-2">
        <div class="text-rose-400 font-heavy text-lg">⚠️ 關卡載入失敗</div>
        <p class="text-xs text-slate-300">請確認資料夾名稱是否為 <code class="text-amber-300">js/stages/</code>，且所有檔案皆已正確存檔。</p>
      </div>
    `;
  }
}

/**
 * 開始闖關流程
 */
function startWorkflow(isStudent = false, forceNew = false) {
  prepareStageIdioms(!isStudent, forceNew);
  switchStage(0);
}

/**
 * 返回首頁
 */
function goHome() {
  stageLoadToken++;
  cleanupCurrentStage();
  document.getElementById("stageContainer").classList.add("hidden");
  document.getElementById("stageNavbar").classList.add("hidden");
  document.getElementById("viewResult").classList.add("hidden");
  document.getElementById("viewWelcome").classList.remove("hidden");
  state.currentStageIndex = -1;
}

/**
 * 顯示結算成就畫面並將進度存回 Firebase
 */
async function showFinalResult() {
  cleanupCurrentStage();
  document.getElementById("stageContainer").classList.add("hidden");
  document.getElementById("stageNavbar").classList.add("hidden");
  document.getElementById("viewResult").classList.remove("hidden");

  const { quizScore, quizPassedIdioms } = state.roundStats;
  document.getElementById("resultScoreTxt").textContent = quizScore;

  const feedback = document.getElementById("resultFeedbackTxt");
  if (quizScore === 100) {
    feedback.textContent = `太精彩了！獲得 100 分滿分！全數掌握今日的成語！本次新掌握 ${quizPassedIdioms.length} 則成語。`;
  } else {
    feedback.textContent = `測驗得分 ${quizScore} 分。本次成功掌握 ${quizPassedIdioms.length} 則成語；答錯的成語未來將再次安排練習！`;
  }

  if (state.currentUser) {
    const today = getTodayStrings();
    const stats = state.currentUser.stats || {};

    const weekDaysSet = new Set(stats.weekDaysSet || []);
    weekDaysSet.add(today.full);
    stats.weekDaysSet = Array.from(weekDaysSet);

    if (quizScore === 100) {
      const weekPerfSet = new Set(stats.weekPerfectSet || []);
      weekPerfSet.add(today.full);
      stats.weekPerfectSet = Array.from(weekPerfSet);
      stats.perfectCount = (stats.perfectCount || 0) + 1;
    }

    stats.totalRounds = (stats.totalRounds || 0) + 1;
    state.currentUser.stats = stats;
    state.currentUser.lastStudyDate = today.full;

    const currentLearnedSet = new Set(state.currentUser.learned || []);
    quizPassedIdioms.forEach((idm) => currentLearnedSet.add(idm));
    state.currentUser.learned = Array.from(currentLearnedSet);

    const newlyUnlocked = checkBadgesUnlock(stats);
    await saveStudentProgress(state.currentUser);
    updateUserBadgeUI();

    // 若本輪有新獲得的徽章，立即彈出慶祝動畫通知學生
    if (newlyUnlocked.length > 0) {
      showBadgeUnlockAnimation(newlyUnlocked);
    }

    const extraBox = document.getElementById("extraChallengeBox");
    const countTxt = document.getElementById("unlearnedCountTxt");
    if (extraBox && countTxt) {
      const totalValid = state.allIdioms.filter((it) => isValidIdiomName(it.idiom)).length;
      const remaining = Math.max(0, totalValid - state.currentUser.learned.length);
      countTxt.textContent = `你目前已掌握 ${state.currentUser.learned.length} 則成語，題庫中還有 ${remaining} 則尚未學習，要繼續挑戰下一組新成語嗎？`;
      extraBox.classList.remove("hidden");
    }
  }
}

/**
 * 開啟登入 / 註冊彈窗
 */
function openAuthModal(mode) {
  currentAuthMode = mode;
  const modal = document.getElementById("authModal");
  const title = document.getElementById("authModalTitle");
  const nameField = document.getElementById("authNameField");
  const nameInput = document.getElementById("authNameInput");
  const submitBtn = document.getElementById("authSubmitBtn");
  document.getElementById("authErrorMsg").classList.add("hidden");

  if (mode === "register") {
    title.textContent = "✨ 註冊學生專屬進度帳號";
    nameField.classList.remove("hidden");
    nameInput.required = true;
    submitBtn.textContent = "建立帳號並登入";
  } else {
    title.textContent = "🔑 登入學生進度帳號";
    nameField.classList.add("hidden");
    nameInput.required = false;
    submitBtn.textContent = "立即登入";
  }
  modal.classList.remove("hidden");
}

/**
 * 檢查學生今日是否已完成過挑戰
 */
function checkStudentStudyStatusAndStart() {
  const today = getTodayStrings();
  if (state.currentUser && state.currentUser.lastStudyDate === today.full) {
    document.getElementById("revisitStudentNameTxt").textContent = state.currentUser.name || "同學";
    document.getElementById("revisitPromptModal").classList.remove("hidden");
  } else {
    resetRoundStats(false);
    startWorkflow(true, false);
  }
}

/**
 * 綁定主外殼所有按鈕與表單事件
 */
function bindGlobalEvents() {
  document.getElementById("brandLogo").addEventListener("click", goHome);
  document.getElementById("btnGoHome").addEventListener("click", goHome);
  document.getElementById("btnResultGoHome").addEventListener("click", goHome);

  document.getElementById("btnGuestStart").addEventListener("click", () => {
    resetRoundStats(false);
    startWorkflow(false, false);
  });

  document.getElementById("btnOpenRegister").addEventListener("click", () => openAuthModal("register"));
  document.getElementById("btnOpenLogin").addEventListener("click", () => openAuthModal("login"));
  document.getElementById("btnCloseAuthModal").addEventListener("click", () => {
    document.getElementById("authModal").classList.add("hidden");
  });

  document.getElementById("btnOpenBadges").addEventListener("click", openBadgesModal);
  document.getElementById("btnCloseBadgesModal").addEventListener("click", closeBadgesModal);

  document.getElementById("btnLogout").addEventListener("click", async () => {
    await logoutStudent();
    updateUserBadgeUI();
    goHome();
  });

  document.getElementById("btnRevisitNew").addEventListener("click", () => {
    document.getElementById("revisitPromptModal").classList.add("hidden");
    resetRoundStats(false);
    startWorkflow(true, true);
  });

  document.getElementById("btnRevisitReview").addEventListener("click", () => {
    document.getElementById("revisitPromptModal").classList.add("hidden");
    resetRoundStats(true);
    startWorkflow(true, false);
  });

  document.getElementById("btnContinueChallenge").addEventListener("click", () => {
    resetRoundStats(false);
    startWorkflow(Boolean(state.currentUser), true);
  });

  document.getElementById("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("authEmailInput").value.trim();
    const password = document.getElementById("authPasswordInput").value.trim();
    const name = document.getElementById("authNameInput").value.trim();
    const errorMsg = document.getElementById("authErrorMsg");
    errorMsg.classList.add("hidden");

    try {
      if (currentAuthMode === "register") {
        await registerStudent(name, email, password);
      } else {
        await loginStudent(email, password);
      }
      updateUserBadgeUI();
      document.getElementById("authModal").classList.add("hidden");
      checkStudentStudyStatusAndStart();
    } catch (err) {
      errorMsg.textContent = "驗證失敗：" + (err.message || "帳號密碼有誤");
      errorMsg.classList.remove("hidden");
    }
  });
}

// 頁面載入完成後啟動主應用程式
window.addEventListener("DOMContentLoaded", async () => {
  bindGlobalEvents();
  initAuthObserver(updateUserBadgeUI);
  await loadGoogleSheets();
});