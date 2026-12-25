/**
 * 關卡菜單設定檔 (stages-config.js)
 * 調整順序或新增關卡，只需修改此陣列即可，大廳導覽列與闖關流程會自動更新
 */
export const STAGES = [
  { id: 'cards',   label: '1. 字卡 📖',   loader: () => import('./stages/stage-cards.js') },
  { id: 'story',   label: '2. 故事 📜',   loader: () => import('./stages/stage-story.js') },
  { id: 'video',   label: '3. 影片 🎬',   loader: () => import('./stages/stage-video.js') },
  { id: 'balloon', label: '4. 射氣球 🎈', loader: () => import('./stages/game-balloon.js') },
  { id: 'fish',    label: '5. 撈金魚 🐟', loader: () => import('./stages/game-fish.js') },
  { id: 'speech',  label: '6. 大聲公 📢', loader: () => import('./stages/game-speech.js') },
  { id: 'quiz',    label: '7. 測驗 📝',   loader: () => import('./stages/stage-quiz.js') }
];