/**
 * Firebase 模組：負責學生帳號註冊、登入、登出與 Firestore 學習紀錄讀寫
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { state } from "../state.js";

const firebaseConfig = {
  apiKey: "AIzaSyClwU5hroDaUzeErOssZrNu8X-EzTRVrc0",
  authDomain: "night-market-idioms.firebaseapp.com",
  projectId: "night-market-idioms",
  storageBucket: "night-market-idioms.firebasestorage.app",
  messagingSenderId: "444055120440",
  appId: "1:444055120440:web:350a8c8d4a8d1eb5be14cd"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

/**
 * 監聽學生登入狀態變化，自動從 Firestore 載入進度並更新畫面
 * @param {Function} onUserChange 狀態更新後的回呼函式
 */
export function initAuthObserver(onUserChange) {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        const docSnap = await getDoc(doc(db, "students", user.uid));
        const data = docSnap.exists() ? docSnap.data() : {};
        state.currentUser = {
          uid: user.uid,
          name: data.name || user.email.split('@')[0],
          learned: data.learnedIdioms || [],
          lastStudyDate: data.lastStudyDate || "",
          badges: data.badges || [],
          stats: data.stats || {}
        };
      } catch (e) {
        console.error("Firestore 讀取錯誤:", e);
        state.currentUser = {
          uid: user.uid,
          name: user.email.split('@')[0],
          learned: [],
          lastStudyDate: "",
          badges: [],
          stats: {}
        };
      }
    } else {
      state.currentUser = null;
    }

    if (typeof onUserChange === "function") {
      onUserChange();
    }
  });
}

/**
 * 註冊新學生帳號並初始化 Firestore 文件
 */
export async function registerStudent(name, email, password) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  const studentName = name || "同學";

  await setDoc(doc(db, "students", cred.user.uid), {
    name: studentName,
    email,
    learnedIdioms: [],
    lastStudyDate: "",
    badges: ["b_first_step"],
    stats: { totalRounds: 0, perfectCount: 0 },
    createdAt: new Date().toISOString()
  });

  state.currentUser = {
    uid: cred.user.uid,
    name: studentName,
    learned: [],
    lastStudyDate: "",
    badges: ["b_first_step"],
    stats: { totalRounds: 0, perfectCount: 0 }
  };
}

/**
 * 學生登入並讀取雲端進度
 */
export async function loginStudent(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  const snap = await getDoc(doc(db, "students", cred.user.uid));
  const d = snap.exists() ? snap.data() : {};

  state.currentUser = {
    uid: cred.user.uid,
    name: d.name || "同學",
    learned: d.learnedIdioms || [],
    lastStudyDate: d.lastStudyDate || "",
    badges: d.badges || [],
    stats: d.stats || {}
  };
}

/**
 * 登出目前帳號
 */
export async function logoutStudent() {
  await signOut(auth);
  state.currentUser = null;
}

/**
 * 將最新學習進度、徽章與統計寫回 Firestore
 */
export async function saveStudentProgress(user) {
  if (!user || !user.uid) return;
  try {
    await updateDoc(doc(db, "students", user.uid), {
      learnedIdioms: user.learned || [],
      lastStudyDate: user.lastStudyDate || "",
      badges: user.badges || [],
      stats: user.stats || {}
    });
  } catch (e) {
    console.error("更新進度失敗:", e);
  }
}