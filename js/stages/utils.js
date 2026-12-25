/**
 * 工具與音效模組：提供網頁合成音效、語音朗讀、日期正規化、成語驗證與 YouTube 網址轉換
 */
let audioCtx = null;

// 預先觸發瀏覽器載入語音清單，避免首次朗讀時抓不到指定聲線
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
}

/**
 * 播放輕巧的網頁合成提示音（答對、答錯、翻卡、發射）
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
  } catch (_) {}
}

/**
 * 挑選較清亮、年輕的台灣中文女聲，方便調高音調模擬可愛小朋友的聲音
 */
function pickCuteZhVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  const zhTWVoices = voices.filter(
    (v) => v.lang && (v.lang.toLowerCase().includes('zh-tw') || v.lang.toLowerCase().includes('zh_tw'))
  );
  if (zhTWVoices.length === 0) return null;

  // 優先挑選聲線較輕柔清亮的女聲（曉雨/曉臻/美佳/Google 國語）
  const preferredKeywords = ['hsiaoyu', 'hsiaochen', 'natural', 'meijia', 'google', 'yating', 'hanhan'];
  for (const kw of preferredKeywords) {
    const found = zhTWVoices.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return zhTWVoices[0];
}

/**
 * 使用瀏覽器內建語音合成朗讀中文文字
 * @param {string} text 要朗讀的內容
 * @param {{ rate?: number, pitch?: number, onEnd?: Function }} [options] 語速、音調與朗讀結束回呼
 */
export function speakText(text, options = {}) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'zh-TW';
  utter.rate = options.rate ?? 0.95;
  utter.pitch = options.pitch ?? 1.0;

  const voice = pickCuteZhVoice();
  if (voice) utter.voice = voice;

  if (typeof options.onEnd === 'function') {
    utter.onend = options.onEnd;
    utter.onerror = options.onEnd;
  }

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