/**
 * 全站共享狀態模組 (state.js)
 * 集中管理登入學生、雲端題庫、今日精選成語與單輪闖關成績統計
 */
export const state = {
  currentUser: null,
  allIdioms: [],
  allStories: [],
  dailyIdioms: [],
  currentStoryItem: null,
  currentStageIndex: -1,
  roundStats: {
    isReviewRun: false,
    balloonAttempts: 0,
    balloonMisses: 0,
    balloonCompleted: false,
    fishAttempts: 0,
    fishMisses: 0,
    fishCompleted: false,
    speechCompleted: false,
    speechHintUsed: 0,
    quizAnswers: [],
    quizScore: 0,
    quizPassedIdioms: []
  }
};

/**
 * 開始新一輪闖關時重置單輪統計資料
 */
export function resetRoundStats(isReviewRun = false) {
  state.roundStats = {
    isReviewRun,
    balloonAttempts: 0,
    balloonMisses: 0,
    balloonCompleted: false,
    fishAttempts: 0,
    fishMisses: 0,
    fishCompleted: false,
    speechCompleted: false,
    speechHintUsed: 0,
    quizAnswers: [],
    quizScore: 0,
    quizPassedIdioms: []
  };
}