// Anonymous Profile + Leaderboard Engine (Local Multi-Profile + Firebase Cloud Ready)
// =========================================================================
// MUỐN BẬT BẢNG XẾP HẠNG ONLINE REAL-TIME CHO CẢ LỚP (MIỄN PHÍ QUA FIREBASE):
// 1. Tạo project miễn phí tại https://console.firebase.google.com
// 2. Bật Authentication -> Anonymous, và tạo Cloud Firestore database
// 3. Dán cấu hình Web App của bạn vào FIREBASE_CONFIG bên dưới rồi git push!
// =========================================================================
window.KTCT_FIREBASE_CONFIG = null;
/* Ví dụ khi muốn bật Online thật:
window.KTCT_FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  appId: "..."
};
*/

window.LEADERBOARD_ENGINE = (() => {
  'use strict';

  const PROFILES_KEY = 'ktct_anon_profiles_v1';
  const AVATARS = ['🦊', '🦉', '🐼', '🐱', '🦁', '🐸', '🐧', '🦄', '🐝', '🐙', '🚀', '⚡'];

  const ADJ_NAMES = [
    'Cú Đêm Ôn Thi', 'Cáo Nhớ Nhanh', 'Gấu Trúc A+', 'Mèo Siêu Tốc',
    'Sư Tử Kinh Tế', 'Chim Cánh Cụt Chăm', 'Ong Thợ Thặng Dư', 'Kỳ Lân Trắc Nghiệm',
    'Bạch Tuộc Đa Năng', 'Tia Chớp Lý Luận', 'Ếch Xanh Học Giỏi', 'Phi Hành Gia A+',
  ];

  // Built-in study rivals so solo learners have motivating milestones to climb past (can toggle off)
  const DEMO_RIVALS = [
    { uid: 'bot_1', nickname: 'Cú Đêm Bất Bại #101', avatar: '🦉', xp: 2650, mastered: 248, bestSurvival: 4200, bestExam: 9.5, isBot: true },
    { uid: 'bot_2', nickname: 'Cáo Thặng Dư #204', avatar: '🦊', xp: 1850, mastered: 192, bestSurvival: 3150, bestExam: 9.0, isBot: true },
    { uid: 'bot_3', nickname: 'Gấu Trúc Học Thuộc #309', avatar: '🐼', xp: 1320, mastered: 150, bestSurvival: 2400, bestExam: 8.5, isBot: true },
    { uid: 'bot_4', nickname: 'Sư Tử Mác-Lênin #412', avatar: '🦁', xp: 880, mastered: 108, bestSurvival: 1750, bestExam: 8.0, isBot: true },
    { uid: 'bot_5', nickname: 'Mèo Khoanh Chuẩn #518', avatar: '🐱', xp: 520, mastered: 68, bestSurvival: 1200, bestExam: 7.5, isBot: true },
    { uid: 'bot_6', nickname: 'Ong Chăm Chỉ #627', avatar: '🐝', xp: 280, mastered: 38, bestSurvival: 750, bestExam: 7.0, isBot: true },
    { uid: 'bot_7', nickname: 'Chim Cánh Cụt #735', avatar: '🐧', xp: 120, mastered: 16, bestSurvival: 420, bestExam: 6.25, isBot: true },
    { uid: 'bot_8', nickname: 'Ếch Xanh Khởi Động #849', avatar: '🐸', xp: 40, mastered: 5, bestSurvival: 180, bestExam: 5.5, isBot: true },
  ];

  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateAnonIdentity() {
    const code = randomInt(100, 999);
    const uid = 'anon_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
    const avatar = AVATARS[randomInt(0, AVATARS.length - 1)];
    const base = ADJ_NAMES[randomInt(0, ADJ_NAMES.length - 1)];
    return {
      uid,
      code: `KT-${randomInt(1000, 9999)}`,
      nickname: `${base} #${code}`,
      avatar,
      createdAt: Date.now(),
    };
  }

  function generateRandomName() {
    const base = ADJ_NAMES[randomInt(0, ADJ_NAMES.length - 1)];
    return `${base} #${randomInt(100, 999)}`;
  }

  // Local multi-profile directory (supports multiple anonymous players on the same device)
  function loadLocalDirectory() {
    try {
      const raw = localStorage.getItem(PROFILES_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveLocalDirectory(dir) {
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(dir));
    } catch {}
  }

  // Cloud state (auto-activated when KTCT_FIREBASE_CONFIG is provided)
  let cloudReady = false;
  let cloudDb = null;
  let cloudAuthUid = null;
  let cloudModule = null;

  async function initCloudIfConfigured() {
    const cfg = window.KTCT_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.projectId) {
      cloudReady = false;
      return { mode: 'local' };
    }
    try {
      const [{ initializeApp }, authMod, fsMod] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js'),
        import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js'),
      ]);
      const app = initializeApp(cfg);
      const auth = authMod.getAuth(app);
      const cred = await authMod.signInAnonymously(auth);
      cloudAuthUid = cred.user.uid;
      cloudDb = fsMod.getFirestore(app);
      cloudModule = fsMod;
      cloudReady = true;
      return { mode: 'cloud', uid: cloudAuthUid };
    } catch (err) {
      console.warn('Firebase cloud init skipped/failed, falling back to local leaderboard:', err);
      cloudReady = false;
      return { mode: 'local', error: err.message };
    }
  }

  async function syncUserEntry(entry) {
    if (!entry || !entry.uid) return;
    // Always save to local directory
    const dir = loadLocalDirectory();
    dir[entry.uid] = {
      uid: entry.uid,
      code: entry.code,
      nickname: entry.nickname,
      avatar: entry.avatar,
      xp: Number(entry.xp) || 0,
      mastered: Number(entry.mastered) || 0,
      bestSurvival: Number(entry.bestSurvival) || 0,
      bestExam: Number(entry.bestExam) || 0,
      sessionsCount: Number(entry.sessionsCount) || 0,
      updatedAt: Date.now(),
      isBot: false,
    };
    saveLocalDirectory(dir);

    // If cloud is connected, sync to Firestore `leaderboard/{uid}`
    if (cloudReady && cloudDb && cloudAuthUid && cloudModule) {
      try {
        const ref = cloudModule.doc(cloudDb, 'leaderboard', cloudAuthUid);
        await cloudModule.setDoc(ref, {
          uid: cloudAuthUid,
          code: entry.code,
          nickname: String(entry.nickname || 'Ẩn danh').slice(0, 32),
          avatar: entry.avatar || '🦊',
          xp: Math.max(0, Math.min(999999, Number(entry.xp) || 0)),
          mastered: Math.max(0, Math.min(300, Number(entry.mastered) || 0)),
          bestSurvival: Math.max(0, Math.min(999999, Number(entry.bestSurvival) || 0)),
          bestExam: Math.max(0, Math.min(10, Number(entry.bestExam) || 0)),
          updatedAt: cloudModule.serverTimestamp(),
        }, { merge: true });
      } catch (e) {
        console.warn('Cloud sync failed:', e);
      }
    }
  }

  async function fetchRankings(metric = 'xp', includeBots = true) {
    const validMetrics = { xp: 'xp', survival: 'bestSurvival', exam: 'bestExam' };
    const field = validMetrics[metric] || 'xp';

    if (cloudReady && cloudDb && cloudModule) {
      try {
        const q = cloudModule.query(
          cloudModule.collection(cloudDb, 'leaderboard'),
          cloudModule.orderBy(field, 'desc'),
          cloudModule.limit(50)
        );
        const snap = await cloudModule.getDocs(q);
        const rows = [];
        snap.forEach((docSnap) => rows.push({ ...docSnap.data(), isBot: false }));
        return { mode: 'cloud', rows };
      } catch (e) {
        console.warn('Cloud fetch failed, using local fallback:', e);
      }
    }

    const dir = loadLocalDirectory();
    let rows = Object.values(dir);
    if (includeBots) {
      rows = rows.concat(DEMO_RIVALS);
    }
    rows.sort((a, b) => {
      const diff = (Number(b[field]) || 0) - (Number(a[field]) || 0);
      if (diff !== 0) return diff;
      return (Number(b.mastered) || 0) - (Number(a.mastered) || 0);
    });
    return { mode: 'local', rows: rows.slice(0, 50) };
  }

  function getLocalProfilesList() {
    return Object.values(loadLocalDirectory()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function removeLocalProfile(uid) {
    const dir = loadLocalDirectory();
    if (dir[uid]) {
      delete dir[uid];
      saveLocalDirectory(dir);
    }
  }

  return {
    AVATARS,
    generateAnonIdentity,
    generateRandomName,
    initCloudIfConfigured,
    syncUserEntry,
    fetchRankings,
    getLocalProfilesList,
    removeLocalProfile,
    isCloudMode: () => cloudReady,
    getCloudUid: () => cloudAuthUid,
  };
})();
