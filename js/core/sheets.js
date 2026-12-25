/**
 * 題庫模組：負責從 Google Sheets 讀取 CSV、解析欄位、提供備援題庫，以及挑選本輪闖關成語
 */
import { state } from "../state.js";
import { getTodayStrings, normalizeDateString, isValidIdiomName } from "./utils.js";

const SHEETS_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vSyhCJkoyR2rrfWI8ggVU2y2yxSnwOIedR7CzYbLGYwqkcVsTiTsyhA-O4B9HroInPi-XqafJURTkcz/pub?output=csv";

// 離線或連線異常時的預設題庫（備援用）
export const TODAY_DEFAULT_IDIOMS = [
  {
    date: "2026-11-08",
    idiom: "約法三章",
    meaning: "指劉邦攻入咸陽後與百姓約定三條法律。後泛指事先訂立簡明扼要、必須共同遵守的約定或規章。",
    example: "在出發畢業旅行前，老師與全體同學約法三章，規定集合時間絕對不可遲到。",
    source: "《史記·高祖本紀》",
    story: "劉邦率軍入咸陽秋毫無犯並退軍霸上，召集群關中父老豪傑推心置腹宣告：「父老苦秦苛法久矣！與父老約，法三章耳：殺人者死，傷人及盜抵罪。餘悉除去秦法。」秦民間之大喜，爭持酒食犒軍，劉邦大得關中心。",
    moral: "組織管理與團隊共事應化繁為簡、公正明晰。制定合情合理、以人為本的明確準則，方能贏得深厚信任與強大凝聚力。",
    youtube: "http://www.youtube.com/watch?v=2KDzjobm5bM"
  },
  {
    date: "2026-11-07",
    idiom: "朝三暮四",
    meaning: "原指狙公用欺騙手段餵養猴子，實質並未改變。後比喻心意不定、反覆無常，或以花招矇騙他人。",
    example: "做學問必須持之以恆，如果朝三暮四、經常更換目標，最後必定一事無成。"
  },
  {
    date: "2026-11-06",
    idiom: "濫竽充數",
    meaning: "不會吹竽的人混在樂隊裡充數。比喻沒有真才實學卻混在同行中充數，或以次充好。",
    example: "我們團隊每個成員都各具專長，絕不允許任何人抱持僥倖心理來濫竽充數。"
  },
  {
    date: "2026-11-05",
    idiom: "對牛彈琴",
    meaning: "對著牛彈奏高雅的琴曲，牛依然低頭吃草。比喻對不懂道理的人講高深道理，徒勞無功。",
    example: "他不重視環境保護，你跟他大談減碳的重要性簡直是對牛彈琴。"
  },
  {
    date: "2026-11-04",
    idiom: "名落孫山",
    meaning: "指投考未中或競賽未獲錄取（孫山為榜上最後一名）。",
    example: "雖然這次甄選名落孫山，但他毫不氣餒，決定充實自我明年捲土重來。"
  }
];

// 成語故事備援資料
export const BASE_STORIES_MAP = {
  "約法三章": {
    date: "2026-11-08",
    idiom: "約法三章",
    meaning: "指劉邦入咸陽後與民約定三條法規。現泛指預先定下幾條簡明扼要、必須嚴格遵守的規矩。",
    example: "全家召開會議約法三章，規定做完功課才能看電視或玩手機。",
    source: "《史記·高祖本紀》",
    story: "劉邦率軍入咸陽秋毫無犯並退軍霸上，召集群關中父老豪傑推心置腹宣告：「父老苦秦苛法久矣！與父老約，法三章耳：殺人者死，傷人及盜抵罪。餘悉除去秦法。」秦民間之大喜，爭持酒食犒軍，劉邦大得關中心。",
    moral: "組織管理與團隊共事應化繁為簡、公正明晰。制定合情合理、以人為本的明確準則，方能贏得深厚信任與強大凝聚力。",
    youtube: "http://www.youtube.com/watch?v=2KDzjobm5bM"
  },
  "朝三暮四": {
    date: "2026-11-07",
    idiom: "朝三暮四",
    meaning: "比喻心意反覆無常，或用詐術欺騙人而實質內容不變。",
    example: "他做決定總是朝三暮四，讓合作的同仁無所適從。",
    source: "《莊子·齊物論》",
    story: "宋國老人狙公養猴，因糧食漸乏欲限其橡實。先謂「朝三而暮四」，眾猴皆怒；狙公遂改稱「朝四而暮三」，眾猴以為早晨多得一個便皆大歡喜臣服順從。實質總數完全未變，猴子卻為表面幻象所惑。",
    moral: "看待事物應具備洞燭幽微的智慧，切莫被表面形式或巧飾話術所蒙蔽；為人處事亦應持守原則與定見，切忌心浮氣躁、朝三暮四、朝令夕改。",
    youtube: "http://www.youtube.com/watch?v=YhqcqEzfhso"
  },
  "濫竽充數": {
    date: "2026-11-06",
    idiom: "濫竽充數",
    meaning: "比喻沒有真才實學的人混在行家裡面充數，或以次品充當好貨。",
    example: "這家老字號餐廳堅持品質，每位廚師都身懷絕技，絕無濫竽充數之人。",
    source: "《韓非子·內儲說上》",
    story: "齊宣王喜聽吹竽且好三百人大合奏，南郭先生不通吹竽卻混入樂隊裝模作樣領取優厚俸祿。後齊湣王即位喜聽獨奏，南郭先生自知無法矇混，遂連夜收拾行囊逃之夭夭。",
    moral: "立身處世唯有具備真實本領方能經得起現實考驗。投機取巧、濫竽充數者即便得逞於一時，面對個別嚴格檢驗時終將原形畢露。",
    youtube: "http://www.youtube.com/watch?v=IqD2XmxBlFg"
  },
  "對牛彈琴": {
    date: "2026-11-05",
    idiom: "對牛彈琴",
    meaning: "比喻對不懂道理的人講述高深的道理，徒費脣舌；亦諷刺說話不看對象。",
    example: "你跟一個完全沒有音樂細胞的人談交響樂的和聲技巧，無異於對牛彈琴。",
    source: "漢·牟融《理惑論》",
    story: "古代樂師公明儀見野暮牛吃草，為其彈奏深奧雅緻的《清角》琴曲，黃牛置若罔聞依然低頭嚼草。公明儀改撥琴弦模擬蚊虻啼鳴與小牛啼聲，黃牛立刻豎耳搖尾傾聽。",
    moral: "溝通交流必須審察對象的理解維度與接收情境，因材施教、因人制宜。若不看對象一味高談闊論，即便立意再良善深奧，亦無法達成溝通之效。",
    youtube: "http://www.youtube.com/watch?v=KgF7RKSaKvg"
  },
  "名落孫山": {
    date: "2026-11-04",
    idiom: "名落孫山",
    meaning: "指考試未被錄取或競選榜上無名。",
    example: "他雖然這次考試名落孫山，但依舊樂觀積極，繼續挑燈夜戰準備下次考試。",
    source: "宋·范公偁《過庭錄》",
    story: "宋代才子孫山與同鄉好友赴京應試。放榜時孫山高中榜尾最後一名，好友則未上榜。孫山先行返鄉，好友之父前來探詢兒子成績，孫山委婉吟詩作答：「解名盡處是孫山，賢郎更在孫山外。」含蓄體貼告知好友名落榜外之實。",
    moral: "面對一時挫折失利切莫妄自菲薄，人生歷程長遠，重新出發必能再開新局；同時為人處世應懂得體察他人心境，委婉待人更見智慧與修養。",
    youtube: "http://www.youtube.com/watch?v=eulTYHNXfUA"
  },
  "刮目相看": {
    date: "2026-11-03",
    idiom: "刮目相看",
    meaning: "用新的眼光看待人。比喻進步神速，不能再用老眼光來看待。",
    example: "經過半年的刻苦研讀，他的數學成績大幅提升，令全班同學刮目相看。",
    source: "《三國志·吳書·呂蒙傳》",
    story: "吳主孫權勸大將呂蒙與蔣欽多研讀典籍增長見識。呂蒙欣然受教，從此手不釋卷、勤學不倦。日後魯肅前往拜訪，與其暢談天下大事，驚覺呂蒙學識淵博、謀略過人，大為嘆服道：「卿今者才略，非復吳下阿蒙！」呂蒙笑答：「士別三日，即更刮目相待。」",
    moral: "奮發圖強、持之以恆地學習，便能徹底脫胎換骨，展現令人驚嘆的新成就與格局。",
    youtube: "http://www.youtube.com/watch?v=AQoFmmbRoas"
  },
  "聞雞起舞": {
    date: "2026-10-30",
    idiom: "聞雞起舞",
    meaning: "清晨聽到雞啼就立刻起床舞劍練武。比喻有志之士奮發圖強、抓緊時光刻苦自勵。",
    example: "想要在激烈的升學競爭中脫穎而出，就必須具備聞雞起舞的毅力，日積月累地充實自我。",
    source: "《晉書·祖逖傳》",
    story: "東晉祖逖與劉琨同懷報國之志，夜半聞雞鳴，祖逖踢醒劉琨謂「此非惡聲，乃催吾輩精進之號」，遂披衣拔劍起舞苦練。兩人日復一日勤練不輟，博覽經史，日後祖逖率軍北伐收復黃河以南失地，劉琨亦成為一代抗敵名將。",
    moral: "胸懷大志者必重在當下踐行，唯有以高度的自律與日月累積的刻苦磨礪，方能將抱負化為經天緯地的實力。",
    youtube: "http://www.youtube.com/watch?v=k9NGlOtf3Dk"
  }
};

/**
 * 標準 RFC-4180 CSV 解析器（支援雙引號內的逗號與換行）
 */
function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = "";
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some(cell => cell !== "")) rows.push(currentRow);
        currentRow = [];
        currentField = "";
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some(cell => cell !== "")) rows.push(currentRow);
        currentRow = [];
        currentField = "";
      } else {
        currentField += char;
      }
    }
  }
  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(cell => cell !== "")) rows.push(currentRow);
  }
  return rows;
}

/**
 * 載入 Google Sheets 題庫（附帶時間戳防快取）
 */
export async function loadGoogleSheets() {
  const badge = document.getElementById("dbTodayBadge");
  try {
    if (badge) badge.textContent = "正在載入雲端題庫與影音典故...";

    const resp = await fetch(`${SHEETS_CSV_URL}&t=${Date.now()}`, { cache: "no-store" });
    const csv = await resp.text();
    const rows = parseCSV(csv);

    const loadedIdioms = [];
    const loadedStories = [];

    if (rows.length > 1) {
      const headers = rows[0].map(h => h.replace(/\s+/g, ''));
      let idxDate = headers.findIndex(h => h.includes("日期"));
      let idxIdiom = headers.findIndex(h => h.includes("成語") && !h.includes("故事") && !h.includes("來源"));
      let idxMeaning = headers.findIndex(h => h.includes("釋義") || h.includes("解釋") || h.includes("意思"));
      let idxExample = headers.findIndex(h => h.includes("完整例句") || (h.includes("例句") && !h.includes("挖空")));
      let idxBlankExample = headers.findIndex(h => h.includes("挖空"));
      let idxFeatured = headers.findIndex(h => h.includes("當日精選") || h.includes("精選"));
      let idxStory = headers.findIndex(h => h.includes("故事"));
      let idxYt = headers.findIndex(h => h.toLowerCase().includes("youtube") || h.includes("影片"));
      let idxSource = headers.findIndex(h => h.includes("來源") || h.includes("出處") || h.includes("典故"));

      if (idxDate === -1) idxDate = 0;
      if (idxIdiom === -1) idxIdiom = 2;
      if (idxMeaning === -1) idxMeaning = 3;
      if (idxExample === -1) idxExample = 4;
      if (idxBlankExample === -1) idxBlankExample = 5;
      if (idxFeatured === -1) idxFeatured = 6;
      if (idxStory === -1) idxStory = 7;
      if (idxYt === -1) idxYt = 8;
      if (idxSource === -1) idxSource = 9;

      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i];
        if (cols.length <= idxIdiom) continue;

        const date = (cols[idxDate] || "").trim();
        const idiom = (cols[idxIdiom] || "").trim();
        const meaning = (cols[idxMeaning] || "").trim();
        const example = (cols[idxExample] || "").trim();
        const blankExample = (cols[idxBlankExample] || "").trim();
        const featured = (cols[idxFeatured] || "").trim();
        const isFeatured = ["是", "true", "y", "1"].includes(featured.toLowerCase());
        const story = (cols[idxStory] || "").trim();
        let youtube = (cols[idxYt] || "").trim();
        const sourceUrl = (cols[idxSource] || "").trim();

        if (!youtube) {
          const foundUrl = cols.find(c => c.includes("youtube.com") || c.includes("youtu.be"));
          if (foundUrl) youtube = foundUrl.trim();
        }

        if (isValidIdiomName(idiom)) {
          const item = {
            date: date || "今日",
            idiom,
            meaning: meaning || "掌握深意，融會貫通。",
            example: example || "在日常生活中靈活運用此成語。",
            blankExample: blankExample || "",
            isFeatured,
            story,
            youtube,
            source: sourceUrl || "教育部成語典"
          };
          loadedIdioms.push(item);

          if (story || youtube || isFeatured) {
            loadedStories.push({
              ...item,
              story: item.story || "典故由來故事記載於史冊...",
              moral: "由古鑑今，領悟人生智慧與哲理。"
            });
          }
        }
      }
    }

    loadedIdioms.sort((a, b) => normalizeDateString(a.date).localeCompare(normalizeDateString(b.date)));
    loadedStories.sort((a, b) => normalizeDateString(a.date).localeCompare(normalizeDateString(b.date)));

    state.allIdioms = loadedIdioms.length > 0 ? loadedIdioms : [...TODAY_DEFAULT_IDIOMS];
    state.allStories = loadedStories.length > 0 ? loadedStories : Object.values(BASE_STORIES_MAP);

    const today = getTodayStrings();
    if (badge) {
      badge.textContent = `雲端題庫連線成功（今日 ${today.full} ‧ 已載入 ${state.allIdioms.length} 則成語與 ${state.allStories.length} 篇典故）`;
    }
  } catch (err) {
    console.warn("使用內建備援題庫:", err);
    state.allIdioms = [...TODAY_DEFAULT_IDIOMS];
    state.allStories = Object.values(BASE_STORIES_MAP);
    if (badge) badge.textContent = "已連線（使用本日精選成語與影音典故）";
  }
}

/**
 * 根據訪客/學生狀態，挑選本輪要學習的 5 則成語與 1 篇典故故事
 */
export function prepareStageIdioms(isGuest = true, forceNew = false) {
  const today = getTodayStrings();
  const normTodayFull = normalizeDateString(today.full);
  const normTodayShort = normalizeDateString(today.short);
  const validPool = state.allIdioms.filter(it => isValidIdiomName(it.idiom));

  if (isGuest || (!forceNew && (!state.currentUser || state.currentUser.lastStudyDate !== today.full))) {
    // 優先匹配今日日期成語
    let matched = validPool.filter(it => {
      const nDate = normalizeDateString(it.date);
      return nDate === normTodayFull || nDate === normTodayShort;
    });

    if (matched.length < 5) {
      const sortedByDate = [...validPool].reverse();
      const uniqueIdioms = new Map();
      matched.forEach(it => uniqueIdioms.set(it.idiom, it));
      for (const it of sortedByDate) {
        if (uniqueIdioms.size >= 5) break;
        uniqueIdioms.set(it.idiom, it);
      }
      state.dailyIdioms = Array.from(uniqueIdioms.values()).slice(0, 5);
    } else {
      state.dailyIdioms = matched.slice(0, 5);
    }

    // 優先抓取今日日期且標記為「當日精選」的故事與影片
    let sMatch =
      state.allStories.find(s => {
        const nDate = normalizeDateString(s.date);
        return isValidIdiomName(s.idiom) && (nDate === normTodayFull || nDate === normTodayShort) && s.isFeatured;
      }) ||
      state.allStories.find(s => {
        const nDate = normalizeDateString(s.date);
        return isValidIdiomName(s.idiom) && (nDate === normTodayFull || nDate === normTodayShort);
      }) ||
      state.allStories.find(s =>
        isValidIdiomName(s.idiom) && state.dailyIdioms.some(d => d.idiom === s.idiom)
      );

    if (!sMatch || !isValidIdiomName(sMatch.idiom)) {
      const validStories = state.allStories.filter(s => isValidIdiomName(s.idiom));
      sMatch = validStories[validStories.length - 1] || BASE_STORIES_MAP["約法三章"] || BASE_STORIES_MAP["聞雞起舞"];
    }
    state.currentStoryItem = { ...sMatch };
  } else {
    // 學生加碼挑戰未學過的成語
    const learnedSet = new Set(state.currentUser?.learned || []);
    const unlearned = validPool.filter(it => !learnedSet.has(it.idiom));
    const pool = unlearned.length >= 5 ? unlearned : validPool;
    state.dailyIdioms = [...pool].sort(() => 0.5 - Math.random()).slice(0, 5);

    const candidateStories = state.allStories.filter(s => isValidIdiomName(s.idiom) && !learnedSet.has(s.idiom));
    if (candidateStories.length > 0) {
      const matchingStory = candidateStories.find(s => state.dailyIdioms.some(d => d.idiom === s.idiom));
      state.currentStoryItem = { ...(matchingStory || candidateStories[Math.floor(Math.random() * candidateStories.length)]) };
    } else {
      state.currentStoryItem = { ...(state.allStories.find(s => isValidIdiomName(s.idiom)) || BASE_STORIES_MAP["約法三章"]) };
    }
  }

  // 補齊故事可能缺少的欄位（由備援表回補）
  if (state.currentStoryItem) {
    const fallbackObj = BASE_STORIES_MAP[state.currentStoryItem.idiom] || {};
    if (!state.currentStoryItem.meaning || !state.currentStoryItem.example) {
      const matchIdiom = validPool.find(it => it.idiom === state.currentStoryItem.idiom) || fallbackObj;
      if (matchIdiom) {
        state.currentStoryItem.meaning = state.currentStoryItem.meaning || matchIdiom.meaning;
        state.currentStoryItem.example = state.currentStoryItem.example || matchIdiom.example;
      }
    }
    state.currentStoryItem.youtube = state.currentStoryItem.youtube || fallbackObj.youtube || "";
    state.currentStoryItem.source =
      state.currentStoryItem.source && state.currentStoryItem.source !== "Arial"
        ? state.currentStoryItem.source
        : fallbackObj.source || "經典古籍";
    state.currentStoryItem.story = state.currentStoryItem.story || fallbackObj.story || "典故由來故事記載於史冊...";
    state.currentStoryItem.moral = state.currentStoryItem.moral || fallbackObj.moral || "由古鑑今，砥礪品德與心志。";
  }
}