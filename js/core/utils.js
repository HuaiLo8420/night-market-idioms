/**
 * 工具模組：負責音效播放、語音朗讀、日期格式化與題庫內容驗證
 */

let audioCtx = null;

/**
 * 播放簡易互動音效（答對、答錯、翻卡、發射彈丸等）
 * @param {number} freq 頻率 (Hz)
 * @param {string} type 波形 ('sine' | 'triangle' | 'sawtooth' | 'square')
 * @param {number} duration 持續時間 (秒)
 */
export function playBeep(freq = 440, type = 'sine', duration = 0.15) {
  try {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) audioCtx = new AudioContext();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (_) {
    // 忽略部分裝置不支援或靜音狀態下的音效錯誤
  }
}

/**
 * 使用瀏覽器內建語音合成朗讀中文文字
 * @param {string} text 要朗讀的內容
 */
export function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'zh-TW';
  utter.rate = 0.95;
  utter.pitch = 1.0;
  window.speechSynthesis.speak(utter);
}

/**
 * 立即停止所有語音朗讀（切換關卡或回首頁時呼叫）
 */
export function stopSpeak() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * 取得今日日期字串（完整 YYYY-MM-DD 與簡短 MM-DD）
 */
export function getTodayStrings() {
  const today = new Date();
  const y = today.getFullYear();
  const m = String(today.getMonth() + 1).padStart(2, '0');
  const d = String(today.getDate()).padStart(2, '0');
  return {
    full: `${y}-${m}-${d}`,
    short: `${m}-${d}`
  };
}

/**
 * 檢查字串是否為日期格式
 */
export function isDateString(str) {
  if (!str) return false;
  const clean = String(str).trim();
  return (
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(clean) ||
    /^\d{1,2}[-/]\d{1,2}$/.test(clean) ||
    /^\d{4}年/.test(clean)
  );
}

/**
 * 將日期字串標準化為 YYYY-MM-DD 或 MM-DD 方便比對
 */
export function normalizeDateString(str) {
  if (!str) return "";
  const s = String(str).trim().replace(/\//g, '-');
  const parts = s.split('-');
  if (parts.length === 3) {
    return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
  } else if (parts.length === 2) {
    return `${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
  }
  return s;
}

/**
 * 過濾試算表匯出時可能混入的程式碼或字型雜訊
 */
export function isCodeGarbage(str) {
  if (!str) return true;
  const s = String(str).trim();
  if (/[{}();=<>]/.test(s)) return true;
  if (/\b(var|let|const|function|return|split|break|typeof|null|undefined)\b/.test(s)) return true;
  if (/^(Arial|Roboto|Calibri|Consolas|sans-serif|serif|normal|bold|italic)$/i.test(s)) return true;
  return false;
}

/**
 * 嚴格檢查是否為合法中文成語（2~8 字且包含中文字）
 */
export function isValidIdiomName(str) {
  if (!str) return false;
  const s = String(str).trim();
  if (isDateString(s) || isCodeGarbage(s)) return false;
  const headerWords = ["成語", "詞語", "日期", "解釋", "例句", "項次", "故事", "出處"];
  if (headerWords.includes(s)) return false;
  if (!/[\u4e00-\u9fa5]/.test(s)) return false;
  if (s.length < 2 || s.length > 8) return false;
  return true;
}

/**
 * 將各種 YouTube 網址轉換為 iframe 嵌入網址
 */
export function extractYouTubeEmbedUrl(urlOrId) {
  if (!urlOrId) return "";
  let id = "";
  const str = String(urlOrId).trim();
  if (str.includes("watch?v=")) {
    id = str.split("watch?v=")[1].split("&")[0];
  } else if (str.includes("youtu.be/")) {
    id = str.split("youtu.be/")[1].split("?")[0];
  } else if (str.includes("embed/")) {
    id = str.split("embed/")[1].split("?")[0];
  } else if (/^[a-zA-Z0-9_-]{11}$/.test(str)) {
    id = str;
  }
  return id ? `https://www.youtube.com/embed/${id}?rel=0&enablejsapi=1` : "";
}