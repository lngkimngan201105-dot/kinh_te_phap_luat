(() => {
  'use strict';

  const QUESTIONS = window.QUESTIONS_DATA || [];
  const CHAPTERS = window.CHAPTERS_DATA || [];
  const VISUALS = window.VISUALS_DATA || { chapters: {}, diagrams: {}, matchDiagramForQuestion: () => null };
  const LB = window.LEADERBOARD_ENGINE;
  const STORAGE_KEY = 'ktct_mastery_v1';
  const ACTIVE_UID_KEY = 'ktct_active_uid_v1';
  const LETTERS = ['A', 'B', 'C', 'D'];

  const RANKS = [
    { name: 'Tân Binh', icon: '🌱', minXp: 0 },
    { name: 'Sinh Viên Chăm Chỉ', icon: '📘', minXp: 200 },
    { name: 'Học Giả Trẻ', icon: '🎓', minXp: 600 },
    { name: 'Chuyên Gia Kinh Tế', icon: '⚖️', minXp: 1300 },
    { name: 'Chiến Thần Mác - Lênin', icon: '🔥', minXp: 2400 },
    { name: 'Huyền Thoại A+', icon: '👑', minXp: 4000 },
  ];

  // ==================== DEFAULT STATE & PERSISTENCE ====================
  function defaultState(profileOverride = null) {
    const profile = profileOverride || (LB ? LB.generateAnonIdentity() : {
      uid: 'anon_local', code: 'KT-1000', nickname: 'Học Giả Ẩn Danh', avatar: '🦊', createdAt: Date.now(),
    });
    return {
      profile,
      xp: 0,
      bestSurvival: 0,
      bestExam: 0,
      bestCombo: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      progress: {}, // qid -> { correct: 0, wrong: 0, streak: 0, mastered: bool, needsReview: bool }
      bookmarks: {}, // qid -> true
      sessions: [], // per-account saved completed tests/practice runs
      settings: {
        theme: 'dark',
        sound: true,
        shuffleOpts: true,
        shuffleQs: true,
        requeueWrong: true,
        autoNext: false,
      },
    };
  }

  function storageKeyFor(uid) {
    return uid ? `${STORAGE_KEY}_${uid}` : STORAGE_KEY;
  }

  let state = loadState();

  function loadState(targetUid = null) {
    try {
      let uid = targetUid || localStorage.getItem(ACTIVE_UID_KEY);
      let raw = uid ? localStorage.getItem(storageKeyFor(uid)) : null;

      // Seamless migration from legacy single-user key
      if (!raw && !targetUid) {
        const legacy = localStorage.getItem(STORAGE_KEY);
        if (legacy) {
          const parsed = JSON.parse(legacy);
          const def = defaultState(parsed.profile || null);
          const migrated = {
            ...def,
            ...parsed,
            profile: parsed.profile || def.profile,
            settings: { ...def.settings, ...(parsed.settings || {}) },
            progress: parsed.progress || {},
            bookmarks: parsed.bookmarks || {},
            sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          };
          localStorage.setItem(ACTIVE_UID_KEY, migrated.profile.uid);
          localStorage.setItem(storageKeyFor(migrated.profile.uid), JSON.stringify(migrated));
          localStorage.removeItem(STORAGE_KEY);
          return migrated;
        }
      }

      if (!raw) {
        const fresh = defaultState();
        localStorage.setItem(ACTIVE_UID_KEY, fresh.profile.uid);
        localStorage.setItem(storageKeyFor(fresh.profile.uid), JSON.stringify(fresh));
        return fresh;
      }

      const parsed = JSON.parse(raw);
      const def = defaultState(parsed.profile || null);
      return {
        ...def,
        ...parsed,
        profile: parsed.profile || def.profile,
        settings: { ...def.settings, ...(parsed.settings || {}) },
        progress: parsed.progress || {},
        bookmarks: parsed.bookmarks || {},
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      };
    } catch {
      return defaultState();
    }
  }

  function countMastered() {
    let m = 0;
    for (const q of QUESTIONS) {
      if (getQStatus(q.id) === 'mastered') m++;
    }
    return m;
  }

  function syncProfileToLeaderboard() {
    if (!LB || !state.profile) return;
    LB.syncUserEntry({
      uid: state.profile.uid,
      code: state.profile.code,
      nickname: state.profile.nickname,
      avatar: state.profile.avatar,
      xp: state.xp,
      mastered: countMastered(),
      bestSurvival: state.bestSurvival,
      bestExam: state.bestExam || 0,
      sessionsCount: (state.sessions || []).length,
    });
  }

  function saveState() {
    try {
      if (state.profile && state.profile.uid) {
        localStorage.setItem(ACTIVE_UID_KEY, state.profile.uid);
        localStorage.setItem(storageKeyFor(state.profile.uid), JSON.stringify(state));
      }
    } catch (e) {
      console.warn('Could not save state', e);
    }
    updateTopbarHUD();
    syncProfileToLeaderboard();
  }

  function recordAccountSession(record) {
    if (!Array.isArray(state.sessions)) state.sessions = [];
    state.sessions.unshift({
      id: 'sess_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      accountUid: state.profile.uid,
      timestamp: Date.now(),
      ...record,
    });
    if (state.sessions.length > 60) state.sessions = state.sessions.slice(0, 60);
    saveState();
  }

  function getQProg(qid) {
    if (!state.progress[qid]) {
      state.progress[qid] = { correct: 0, wrong: 0, streak: 0, mastered: false, needsReview: false };
    }
    return state.progress[qid];
  }

  function getQStatus(qid) {
    const p = state.progress[qid];
    if (!p || (p.correct === 0 && p.wrong === 0)) return 'new';
    if (p.needsReview) return 'wrong';
    if (p.mastered) return 'mastered';
    return 'learning';
  }

  // ==================== AUDIO ENGINE (WEB AUDIO SYNTH) ====================
  let audioCtx = null;
  function getAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.11, delay = 0) {
    if (!state.settings.sound) return;
    try {
      const ctx = getAudio();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration + 0.02);
    } catch {}
  }

  const SFX = {
    correct(combo = 1) {
      const pitchBoost = Math.min(combo - 1, 8) * 35;
      playTone(523 + pitchBoost, 0.1, 'triangle', 0.11, 0);
      playTone(659 + pitchBoost, 0.15, 'triangle', 0.12, 0.07);
    },
    wrong() {
      playTone(210, 0.16, 'sawtooth', 0.08, 0);
      playTone(165, 0.22, 'sawtooth', 0.08, 0.1);
    },
    flip() {
      playTone(420, 0.06, 'sine', 0.06, 0);
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => playTone(f, 0.18, 'triangle', 0.12, i * 0.09));
    },
    lifeline() {
      playTone(740, 0.08, 'sine', 0.09, 0);
      playTone(988, 0.12, 'sine', 0.09, 0.07);
    },
  };

  // ==================== UTILITIES ====================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalizeVN(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatQuestionText(str) {
    let html = escapeHtml(str);
    html = html.replace(/\b(KHÔNG|SAI|NGOẠI TRỪ|không thuộc|không phải)\b/g, '<span class="kw-warn">$1</span>');
    html = html.replace(/(Điền từ thích hợp[^:.]*[:.]?)/gi, '<span class="kw-fill">$1</span>');
    return html;
  }

  function getChapterObj(chId) {
    return CHAPTERS.find((c) => c.id === chId) || CHAPTERS[0];
  }

  function showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('#toast-container').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  function launchConfetti() {
    const canvas = $('#confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#06b6d4', '#a855f7'];
    const pieces = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.vy += 0.06;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frames++;
      if (frames < 130) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  function addXP(amount) {
    if (amount <= 0) return;
    const oldRank = getRank(state.xp).name;
    state.xp += amount;
    const newRank = getRank(state.xp);
    saveState();
    if (newRank.name !== oldRank) {
      SFX.victory();
      launchConfetti();
      showToast(`🎉 Thăng hạng: ${newRank.icon} ${newRank.name}!`);
    }
  }

  function getRank(xp) {
    let cur = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        cur = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100)) : 100;
    return { ...cur, next, pct };
  }

  // ==================== VIEW ROUTER ====================
  let currentView = 'home';

  function showView(name) {
    stopAllTimers();
    currentView = name;
    $$('.view').forEach((v) => v.classList.remove('active'));
    const target = $(`#view-${name}`);
    if (target) target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (name === 'home') renderHome();
    if (name === 'bank') renderBank();
  }

  function stopAllTimers() {
    if (playState.timerInterval) {
      clearInterval(playState.timerInterval);
      playState.timerInterval = null;
    }
    if (playState.autoNextTimeout) {
      clearTimeout(playState.autoNextTimeout);
      playState.autoNextTimeout = null;
    }
    if (examState.timerInterval) {
      clearInterval(examState.timerInterval);
      examState.timerInterval = null;
    }
  }

  // ==================== TOPBAR & THEME ====================
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    $('#btn-theme').textContent = state.settings.theme === 'dark' ? '☀️' : '🌙';
    $('#btn-sound').textContent = state.settings.sound ? '🔊' : '🔇';
  }

  function updateTopbarHUD() {
    const r = getRank(state.xp);
    const prof = state.profile || { avatar: '🦊', nickname: 'Ẩn danh' };
    $('#hud-rank-icon').textContent = prof.avatar || r.icon;
    $('#hud-rank-name').textContent = prof.nickname.length > 16 ? prof.nickname.slice(0, 15) + '…' : prof.nickname;
    $('#hud-xp').textContent = `${state.xp.toLocaleString()} XP`;
    $('#hud-xp-fill').style.width = `${r.pct}%`;
    if ($('#hero-anon-avatar')) $('#hero-anon-avatar').textContent = prof.avatar;
    if ($('#hero-anon-name')) $('#hero-anon-name').textContent = prof.nickname;
    if ($('#hero-sessions-count')) $('#hero-sessions-count').textContent = (state.sessions || []).length;
  }

  // ==================== HOME DASHBOARD ====================
  function renderHome() {
    let mastered = 0, learning = 0, wrong = 0, bookmarked = 0;
    const chStats = {};
    CHAPTERS.forEach((c) => { chStats[c.id] = { total: 0, mastered: 0, wrong: 0 }; });

    QUESTIONS.forEach((q) => {
      const st = getQStatus(q.id);
      chStats[q.chapter].total++;
      if (st === 'mastered') { mastered++; chStats[q.chapter].mastered++; }
      else if (st === 'learning') learning++;
      else if (st === 'wrong') { wrong++; chStats[q.chapter].wrong++; }
      if (state.bookmarks[q.id]) bookmarked++;
    });

    const pct = QUESTIONS.length ? Math.round((mastered / QUESTIONS.length) * 100) : 0;
    const circumference = 2 * Math.PI * 50;
    $('#home-ring-fill').style.strokeDashoffset = circumference * (1 - pct / 100);
    $('#home-mastery-pct').textContent = `${pct}%`;

    $('#stat-mastered').textContent = mastered;
    $('#stat-learning').textContent = learning;
    $('#stat-wrong').textContent = wrong;
    $('#stat-best-survival').textContent = state.bestSurvival;

    // Quick alert banners
    const banners = [];
    if (wrong > 0) {
      banners.push(`
        <button class="alert-banner alert-wrong" id="banner-wrong">
          <span>🎯 Bạn đang có <strong>${wrong} câu từng làm sai</strong> cần ôn lại để nhớ chắc!</span>
          <span class="alert-cta">Ôn ngay →</span>
        </button>
      `);
    }
    if (bookmarked > 0) {
      banners.push(`
        <button class="alert-banner alert-bookmark" id="banner-bookmark">
          <span>⭐ Bạn đã đánh dấu <strong>${bookmarked} câu hỏi quan trọng</strong>.</span>
          <span class="alert-cta">Luyện câu đã lưu →</span>
        </button>
      `);
    }
    $('#quick-banners').innerHTML = banners.join('');
    if ($('#banner-wrong')) {
      $('#banner-wrong').onclick = () => {
        const list = QUESTIONS.filter((q) => getQStatus(q.id) === 'wrong');
        startPlaySession({ mode: 'practice', label: '🎯 Ôn câu từng làm sai', questions: list });
      };
    }
    if ($('#banner-bookmark')) {
      $('#banner-bookmark').onclick = () => {
        const list = QUESTIONS.filter((q) => state.bookmarks[q.id]);
        startPlaySession({ mode: 'practice', label: '⭐ Ôn câu đã đánh dấu', questions: list });
      };
    }

    // Chapters grid with bespoke illustrations & keyword chips
    $('#chapters-grid').innerHTML = CHAPTERS.map((c) => {
      const s = chStats[c.id];
      const vis = VISUALS.chapters[c.id] || {};
      const cpct = s.total ? Math.round((s.mastered / s.total) * 100) : 0;
      return `
        <div class="chapter-card">
          <div class="ch-cover">
            <img src="${vis.image || ''}" alt="${c.short}" loading="lazy" />
            <div class="ch-cover-overlay">
              <span class="ch-cover-badge">${c.icon} ${c.short}</span>
              ${s.wrong > 0 ? `<span class="ch-wrong-pill">${s.wrong} sai</span>` : `<span class="ch-cover-badge">${cpct}%</span>`}
            </div>
          </div>
          <div class="ch-body">
            <div class="ch-name">${vis.shortTitle || c.name}</div>
            <div class="ch-chips">
              ${(vis.chips || []).map((t) => `<span class="ch-chip">${t}</span>`).join('')}
            </div>
            <div class="ch-progress-row">
              <span>Đã thuộc: <strong>${s.mastered}/${s.total}</strong></span>
              <span>${cpct}%</span>
            </div>
            <div class="ch-bar"><div class="ch-bar-fill" style="width:${cpct}%"></div></div>
            <div class="ch-actions">
              <button class="ch-btn-play" data-ch-play="${c.id}">⚡ Luyện</button>
              <button class="ch-btn-fc" data-ch-fc="${c.id}">🃏 Thẻ</button>
              <button class="ch-btn-mm" data-ch-mm="${c.id}">🗺️ Sơ đồ</button>
            </div>
          </div>
        </div>
      `;
    }).join('');

    $$('[data-ch-play]').forEach((btn) => {
      btn.onclick = () => {
        const cid = Number(btn.dataset.chPlay);
        openPracticeSetup(cid);
      };
    });
    $$('[data-ch-fc]').forEach((btn) => {
      btn.onclick = () => {
        const cid = Number(btn.dataset.chFc);
        openFlashcards(String(cid), 'all');
      };
    });
    $$('[data-ch-mm]').forEach((btn) => {
      btn.onclick = () => {
        openMindmaps(Number(btn.dataset.chMm));
      };
    });
  }

  // ==================== SETUP SCREENS (PRACTICE & EXAM) ====================
  function openPracticeSetup(preselectedChapter = 'all') {
    $('#setup-title').textContent = '⚡ Thiết lập Chinh Phục Trắc Nghiệm';
    let selectedScope = String(preselectedChapter);
    let selectedFilter = 'all';
    let selectedCount = '20';

    const scopeChoices = [
      { id: 'all', title: '🌍 Toàn bộ 300 câu', sub: 'Cả đề chính & bổ sung' },
      { id: 'main', title: '📄 Bộ đề chính', sub: '250 câu hỏi ôn tập' },
      { id: 'supplement', title: '✨ Bộ đề bổ sung', sub: '50 câu hỏi bổ sung' },
      ...CHAPTERS.map((c) => ({ id: String(c.id), title: `${c.icon} ${c.short}`, sub: c.name.slice(0, 34) + '…' })),
    ];

    const filterChoices = [
      { id: 'all', title: 'Tất cả câu hỏi', sub: 'Luyện toàn diện' },
      { id: 'unmastered', title: '🎯 Ưu tiên chưa thuộc', sub: 'Bỏ qua câu đã thuộc' },
      { id: 'wrong', title: '❌ Chỉ câu hay sai', sub: 'Trị dứt điểm câu hay nhầm' },
      { id: 'bookmarked', title: '⭐ Câu đã đánh dấu', sub: 'Ôn câu bạn đã lưu' },
    ];

    const countChoices = [
      { id: '15', title: '15 câu', sub: 'Nhanh gọn ~3 phút' },
      { id: '25', title: '25 câu', sub: 'Vừa sức ~5 phút' },
      { id: '50', title: '50 câu', sub: 'Trọn 1 chương' },
      { id: '999', title: 'Tất cả', sub: 'Chinh phục hết' },
    ];

    function getMatchingPool() {
      return QUESTIONS.filter((q) => {
        if (selectedScope === 'main' && q.source !== 'main') return false;
        if (selectedScope === 'supplement' && q.source !== 'supplement') return false;
        if (/^[1-6]$/.test(selectedScope) && q.chapter !== Number(selectedScope)) return false;
        const st = getQStatus(q.id);
        if (selectedFilter === 'unmastered' && st === 'mastered') return false;
        if (selectedFilter === 'wrong' && st !== 'wrong') return false;
        if (selectedFilter === 'bookmarked' && !state.bookmarks[q.id]) return false;
        return true;
      });
    }

    function renderSetup() {
      const pool = getMatchingPool();
      const actualCount = Math.min(pool.length, Number(selectedCount));
      $('#setup-body').innerHTML = `
        <div class="setup-group">
          <label class="group-lbl">1. Chọn phạm vi câu hỏi</label>
          <div class="choice-grid">
            ${scopeChoices.map((c) => `
              <button class="choice-card ${selectedScope === c.id ? 'selected' : ''}" data-scope="${c.id}">
                <strong>${c.title}</strong>
                <small>${c.sub}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setup-group">
          <label class="group-lbl">2. Bộ lọc thông minh</label>
          <div class="choice-grid">
            ${filterChoices.map((c) => `
              <button class="choice-card ${selectedFilter === c.id ? 'selected' : ''}" data-filter="${c.id}">
                <strong>${c.title}</strong>
                <small>${c.sub}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setup-group">
          <label class="group-lbl">3. Số lượng câu mỗi phiên</label>
          <div class="choice-grid">
            ${countChoices.map((c) => `
              <button class="choice-card ${selectedCount === c.id ? 'selected' : ''}" data-count="${c.id}">
                <strong>${c.title}</strong>
                <small>${c.sub}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setup-footer">
          <span style="margin-right:auto;font-size:13.5px;color:var(--text-muted);align-self:center">
            Tìm thấy <strong>${pool.length}</strong> câu phù hợp ${actualCount > 0 ? `(sẽ luyện <strong>${actualCount}</strong> câu)` : ''}
          </span>
          <button class="primary-btn" id="btn-start-practice" ${actualCount === 0 ? 'disabled' : ''}>
            ⚡ Bắt đầu (${actualCount} câu)
          </button>
        </div>
      `;

      $$('[data-scope]').forEach((b) => (b.onclick = () => { selectedScope = b.dataset.scope; renderSetup(); }));
      $$('[data-filter]').forEach((b) => (b.onclick = () => { selectedFilter = b.dataset.filter; renderSetup(); }));
      $$('[data-count]').forEach((b) => (b.onclick = () => { selectedCount = b.dataset.count; renderSetup(); }));
      $('#btn-start-practice').onclick = () => {
        let list = getMatchingPool();
        // Prioritize wrong & new questions when slicing a subset
        if (state.settings.shuffleQs) {
          const wrongFirst = shuffle(list.filter((q) => getQStatus(q.id) === 'wrong'));
          const rest = shuffle(list.filter((q) => getQStatus(q.id) !== 'wrong'));
          list = [...wrongFirst, ...rest];
        }
        list = list.slice(0, Number(selectedCount));
        const scObj = scopeChoices.find((c) => c.id === selectedScope);
        startPlaySession({
          mode: 'practice',
          label: scObj ? scObj.title : 'Luyện tập',
          questions: list,
        });
      };
    }

    renderSetup();
    showView('setup');
  }

  function openExamSetup() {
    $('#setup-title').textContent = '📝 Tạo Đề Thi Thử Cuối Kỳ';
    let preset = '50';
    let scope = 'all';

    const presets = [
      { id: '40', count: 40, mins: 30, title: '40 câu • 30 phút', sub: 'Đề chuẩn rút gọn' },
      { id: '50', count: 50, mins: 40, title: '50 câu • 40 phút', sub: 'Đề thi cuối kỳ tiêu chuẩn' },
      { id: '60', count: 60, mins: 45, title: '60 câu • 45 phút', sub: 'Thử thách cường độ cao' },
    ];
    const scopes = [
      { id: 'all', title: '🌍 Trộn đều 6 Chương (300 câu)', sub: 'Phân bổ đều số câu mỗi chương' },
      { id: 'main', title: '📄 Chỉ Bộ đề chính (250 câu)', sub: 'Cân đối 6 chương từ đề chính' },
      { id: 'supplement', title: '✨ Trọn Bộ bổ sung (50 câu)', sub: 'Thi thử đúng 50 câu bổ sung' },
    ];

    function render() {
      const p = presets.find((x) => x.id === preset);
      const qCount = scope === 'supplement' ? Math.min(p.count, 50) : p.count;
      $('#setup-body').innerHTML = `
        <div class="setup-group">
          <label class="group-lbl">1. Cấu trúc đề thi</label>
          <div class="choice-grid">
            ${presets.map((x) => `
              <button class="choice-card ${preset === x.id ? 'selected' : ''}" data-preset="${x.id}">
                <strong>${x.title}</strong>
                <small>${x.sub}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setup-group">
          <label class="group-lbl">2. Nguồn ngân hàng câu hỏi</label>
          <div class="choice-grid">
            ${scopes.map((x) => `
              <button class="choice-card ${scope === x.id ? 'selected' : ''}" data-escope="${x.id}">
                <strong>${x.title}</strong>
                <small>${x.sub}</small>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setup-footer">
          <span style="margin-right:auto;font-size:13px;color:var(--text-muted);align-self:center">
            ⏱️ ${p.mins} phút • ${qCount} câu • Thang điểm 10
          </span>
          <button class="primary-btn" id="btn-launch-exam">📝 Bắt đầu làm bài thi</button>
        </div>
      `;
      $$('[data-preset]').forEach((b) => (b.onclick = () => { preset = b.dataset.preset; render(); }));
      $$('[data-escope]').forEach((b) => (b.onclick = () => { scope = b.dataset.escope; render(); }));
      $('#btn-launch-exam').onclick = () => startExam(qCount, p.mins, scope);
    }

    render();
    showView('setup');
  }

  // ==================== PLAY ENGINE (PRACTICE + SURVIVAL) ====================
  let playState = {
    mode: 'practice', // 'practice' | 'survival'
    label: '',
    queue: [],
    index: 0,
    totalOriginal: 0,
    answered: false,
    combo: 0,
    maxCombo: 0,
    lifelines: 2,
    used5050OnCurrent: false,
    correctCount: 0,
    wrongCount: 0,
    sessionXP: 0,
    hearts: 3,
    survivalScore: 0,
    timeLeft: 15,
    timeMax: 15,
    timerInterval: null,
    autoNextTimeout: null,
    currentShuffledOpts: [],
    history: [], // { q, userOrigIdx, isCorrect }
  };

  function buildDisplayOptions(q) {
    const items = q.options.map((text, origIdx) => ({ text, origIdx }));
    return state.settings.shuffleOpts ? shuffle(items) : items;
  }

  function startPlaySession({ mode, label, questions }) {
    if (!questions || questions.length === 0) {
      showToast('Không có câu hỏi nào phù hợp!');
      return;
    }
    stopAllTimers();
    const queue = questions.map((q) => ({ q, isRetry: false }));
    playState = {
      mode,
      label,
      queue,
      index: 0,
      totalOriginal: queue.length,
      answered: false,
      combo: 0,
      maxCombo: 0,
      lifelines: mode === 'survival' ? 2 : 3,
      used5050OnCurrent: false,
      correctCount: 0,
      wrongCount: 0,
      sessionXP: 0,
      hearts: 3,
      survivalScore: 0,
      timeLeft: 15,
      timeMax: 15,
      timerInterval: null,
      autoNextTimeout: null,
      currentShuffledOpts: [],
      history: [],
    };
    showView('play');
    renderPlayQuestion();
  }

  function startSurvivalMode() {
    const pool = shuffle(QUESTIONS);
    startPlaySession({
      mode: 'survival',
      label: '🔥 Sinh Tồn Tốc Độ',
      questions: pool,
    });
  }

  function renderPlayQuestion() {
    if (playState.timerInterval) {
      clearInterval(playState.timerInterval);
      playState.timerInterval = null;
    }
    if (playState.autoNextTimeout) {
      clearTimeout(playState.autoNextTimeout);
      playState.autoNextTimeout = null;
    }

    if (playState.index >= playState.queue.length || (playState.mode === 'survival' && playState.hearts <= 0)) {
      finishPlaySession();
      return;
    }

    const entry = playState.queue[playState.index];
    const q = entry.q;
    playState.answered = false;
    playState.used5050OnCurrent = false;
    playState.currentShuffledOpts = buildDisplayOptions(q);

    // HUD updates
    const isSurv = playState.mode === 'survival';
    $('#play-mode-label').textContent = playState.label;
    $('#play-counter').textContent = isSurv
      ? `Câu #${playState.index + 1}`
      : `Câu ${playState.index + 1} / ${playState.queue.length}`;
    const pct = isSurv
      ? Math.min(100, (playState.correctCount / 30) * 100)
      : Math.round((playState.index / playState.queue.length) * 100);
    $('#play-progress-fill').style.width = `${pct}%`;

    $('#survival-hearts').classList.toggle('hidden', !isSurv);
    $('#survival-score-box').classList.toggle('hidden', !isSurv);
    $('#survival-timer-wrap').classList.toggle('hidden', !isSurv);
    if (isSurv) {
      $('#survival-hearts').textContent = '❤️'.repeat(playState.hearts) + '🖤'.repeat(Math.max(0, 3 - playState.hearts));
      $('#survival-score').textContent = playState.survivalScore;
    }

    // Combo
    if (playState.combo >= 2) {
      $('#combo-badge').textContent = playState.combo >= 5 ? `⚡ FEVER x${playState.combo}` : `🔥 x${playState.combo}`;
      $('#combo-badge').classList.remove('hidden');
    } else {
      $('#combo-badge').classList.add('hidden');
    }

    // Lifeline & Bookmark
    $('#lifeline-count').textContent = playState.lifelines;
    $('#btn-5050').disabled = playState.lifelines <= 0;
    const isBm = !!state.bookmarks[q.id];
    $('#btn-bookmark').textContent = isBm ? '★' : '☆';
    $('#btn-bookmark').classList.toggle('active', isBm);

    // Card Metadata & Chapter Visual Strip
    const ch = getChapterObj(q.chapter);
    const vis = VISUALS.chapters[q.chapter] || {};
    $('#q-visual-thumb').src = vis.image || '';
    $('#q-visual-sub').textContent = `${vis.shortTitle || ch.name} • ${(vis.chips || []).slice(0, 2).join(' · ')}`;
    $('#q-chapter-pill').textContent = `${ch.icon} ${ch.short}`;
    $('#q-source-pill').textContent = `${q.source === 'main' ? 'Đề chính' : 'Bổ sung'} #${q.number}`;
    const st = getQStatus(q.id);
    const stMap = { new: '🆕 Mới', learning: '📘 Đang ôn', mastered: '✅ Đã thuộc', wrong: '⚠️ Hay sai' };
    $('#q-status-pill').textContent = stMap[st];
    $('#q-retry-pill').classList.toggle('hidden', !entry.isRetry);

    // Question & Options
    $('#q-text').innerHTML = formatQuestionText(q.question);
    $('#feedback-bar').classList.add('hidden');
    $('#play-tip-box').classList.add('hidden');
    $('#play-tip-box').textContent = '';
    $('#play-diagram-box').classList.add('hidden');
    $('#play-diagram-box').innerHTML = '';
    $('#question-card').classList.remove('shake');

    $('#options-list').innerHTML = playState.currentShuffledOpts.map((opt, idx) => `
      <button class="option-btn" data-opt-idx="${idx}">
        <span class="opt-key">${LETTERS[idx]}</span>
        <span class="opt-body">${escapeHtml(opt.text)}</span>
      </button>
    `).join('');

    $$('#options-list .option-btn').forEach((btn) => {
      btn.onclick = () => handlePlayAnswer(Number(btn.dataset.optIdx));
    });

    // Survival timer
    if (isSurv) {
      playState.timeMax = Math.max(10, 15 - Math.floor(playState.correctCount / 10));
      playState.timeLeft = playState.timeMax;
      updateSurvivalTimerUI();
      playState.timerInterval = setInterval(() => {
        playState.timeLeft = Math.max(0, playState.timeLeft - 0.1);
        updateSurvivalTimerUI();
        if (playState.timeLeft <= 0) {
          clearInterval(playState.timerInterval);
          playState.timerInterval = null;
          handlePlayAnswer(-1); // timeout
        }
      }, 100);
    }
  }

  function updateSurvivalTimerUI() {
    const ratio = (playState.timeLeft / playState.timeMax) * 100;
    const fill = $('#survival-timer-fill');
    fill.style.width = `${ratio}%`;
    fill.classList.toggle('danger', playState.timeLeft <= 4);
    $('#survival-timer-text').textContent = `${playState.timeLeft.toFixed(1)}s`;
  }

  function use5050() {
    if (playState.answered || playState.used5050OnCurrent || playState.lifelines <= 0) return;
    const q = playState.queue[playState.index].q;
    const wrongDisplayIndices = [];
    playState.currentShuffledOpts.forEach((o, i) => {
      if (o.origIdx !== q.answer) wrongDisplayIndices.push(i);
    });
    const toRemove = shuffle(wrongDisplayIndices).slice(0, 2);
    toRemove.forEach((idx) => {
      const btn = $(`#options-list .option-btn[data-opt-idx="${idx}"]`);
      if (btn) {
        btn.classList.add('eliminated');
        btn.disabled = true;
      }
    });
    playState.lifelines--;
    playState.used5050OnCurrent = true;
    $('#lifeline-count').textContent = playState.lifelines;
    $('#btn-5050').disabled = true;
    SFX.lifeline();
  }

  function handlePlayAnswer(displayIdx) {
    if (playState.answered) return;
    playState.answered = true;
    if (playState.timerInterval) {
      clearInterval(playState.timerInterval);
      playState.timerInterval = null;
    }
    $('#btn-5050').disabled = true;

    const entry = playState.queue[playState.index];
    const q = entry.q;
    const chosen = displayIdx >= 0 ? playState.currentShuffledOpts[displayIdx] : null;
    const isCorrect = chosen ? chosen.origIdx === q.answer : false;

    // Reveal button styles
    const btns = $$('#options-list .option-btn');
    btns.forEach((b, i) => {
      b.disabled = true;
      const opt = playState.currentShuffledOpts[i];
      if (opt.origIdx === q.answer) b.classList.add('correct');
      else if (i === displayIdx && !isCorrect) b.classList.add('wrong');
    });

    // Update persistent mastery stats
    const prog = getQProg(q.id);
    state.totalAnswered++;
    if (isCorrect) {
      state.totalCorrect++;
      prog.correct++;
      prog.streak++;
      if (prog.streak >= 2 || (prog.correct >= 1 && prog.wrong === 0 && !entry.isRetry)) {
        // Mastered after 2 consecutive correct, or 1 clean correct if never wrong? Let's require streak >= 2 for true mastery, OR streak >= 1 if never missed!
        // Requiring streak >= 2 ensures solid memorization, wait: for 300 questions, 1 clean correct = mastered (unless previously missed, then needs 2 consecutive).
        if (prog.wrong === 0 || prog.streak >= 2) {
          prog.mastered = true;
          prog.needsReview = false;
        }
      }
      playState.correctCount++;
      playState.combo++;
      if (playState.combo > playState.maxCombo) playState.maxCombo = playState.combo;
      if (playState.combo > state.bestCombo) state.bestCombo = playState.combo;

      const mult = Math.min(3, 1 + Math.floor(playState.combo / 3) * 0.5);
      const earnedXp = Math.round(10 * mult);
      playState.sessionXP += earnedXp;

      if (playState.mode === 'survival') {
        const speedBonus = Math.round(playState.timeLeft * 5);
        const pts = Math.round((100 + speedBonus) * mult);
        playState.survivalScore += pts;
        $('#survival-score').textContent = playState.survivalScore;
        if (playState.survivalScore > state.bestSurvival) {
          state.bestSurvival = playState.survivalScore;
        }
      }

      // Bonus lifeline every 5 streak
      let bonusMsg = '';
      if (playState.combo > 0 && playState.combo % 5 === 0) {
        playState.lifelines++;
        $('#lifeline-count').textContent = playState.lifelines;
        bonusMsg = ' • 🎁 Thưởng +1 trợ giúp 50/50!';
      }

      addXP(earnedXp);
      SFX.correct(playState.combo);

      const fb = $('#feedback-bar');
      fb.className = 'feedback-bar is-correct';
      $('#feedback-msg').innerHTML = `✅ Chính xác! <strong>+${earnedXp} XP</strong>${playState.combo >= 2 ? ` (Combo x${playState.combo})` : ''}${bonusMsg}`;
      fb.classList.remove('hidden');

      if (state.settings.autoNext) {
        playState.autoNextTimeout = setTimeout(() => nextPlayQuestion(), 850);
      }
    } else {
      prog.wrong++;
      prog.streak = 0;
      prog.mastered = false;
      prog.needsReview = true;
      playState.wrongCount++;
      playState.combo = 0;

      $('#question-card').classList.add('shake');
      SFX.wrong();

      let extraNote = '';
      if (playState.mode === 'survival') {
        playState.hearts--;
        $('#survival-hearts').textContent = '❤️'.repeat(Math.max(0, playState.hearts)) + '🖤'.repeat(Math.min(3, 3 - playState.hearts));
        extraNote = playState.hearts <= 0 ? '💔 Hết trái tim! Kết thúc lượt chơi.' : `Còn ${playState.hearts} trái tim.`;
      } else if (state.settings.requeueWrong) {
        // Re-insert this question 3–4 slots later so user actively recalls it!
        const insertAt = Math.min(playState.queue.length, playState.index + 4);
        playState.queue.splice(insertAt, 0, { q, isRetry: true });
        extraNote = '🔁 Câu này đã được xếp lặp lại sau vài câu để bạn ghi nhớ ngay!';
      }

      saveState();

      const fb = $('#feedback-bar');
      fb.className = 'feedback-bar is-wrong';
      const prefix = displayIdx === -1 ? '⏱️ Hết giờ!' : '❌ Chưa chính xác!';
      $('#feedback-msg').innerHTML = `${prefix} Đáp án đúng: <strong>${escapeHtml(q.options[q.answer])}</strong><small>${extraNote}</small>`;
      fb.classList.remove('hidden');
    }

    // Record unique history (keep latest or first attempt for review)
    if (!entry.isRetry) {
      playState.history.push({ q, userOrigIdx: chosen ? chosen.origIdx : -1, isCorrect });
    }

    // Update next button text, contextual mnemonic tip & SVG memory diagram
    const isOver = (playState.mode === 'survival' && playState.hearts <= 0) || (playState.index + 1 >= playState.queue.length);
    $('#btn-next-q').textContent = isOver ? 'Xem kết quả 🏆' : 'Câu tiếp theo ↵';

    const tipText = VISUALS.matchTipForQuestion ? VISUALS.matchTipForQuestion(q) : '';
    const tipBox = $('#play-tip-box');
    if (tipText) {
      tipBox.textContent = tipText;
      tipBox.classList.remove('hidden');
    } else {
      tipBox.classList.add('hidden');
    }

    const matchedDiag = VISUALS.matchDiagramForQuestion(q);
    const diagBtn = $('#btn-toggle-diagram');
    const diagBox = $('#play-diagram-box');
    if (matchedDiag) {
      diagBtn.classList.remove('hidden');
      diagBox.innerHTML = `<div class="diagram-title"><span>${matchedDiag.title}</span><small style="color:var(--text-muted)">Ghi nhớ bằng hình ảnh</small></div>${matchedDiag.svg}`;
      // Auto-expand visual diagram when user answers wrong (in practice mode) to reinforce memory!
      if (!isCorrect && playState.mode === 'practice') {
        diagBox.classList.remove('hidden');
        diagBtn.textContent = '🙈 Ẩn sơ đồ';
      } else {
        diagBox.classList.add('hidden');
        diagBtn.textContent = '🗺️ Sơ đồ nhớ nhanh';
      }
    } else {
      diagBtn.classList.add('hidden');
      diagBox.classList.add('hidden');
    }
  }

  function nextPlayQuestion() {
    if (playState.autoNextTimeout) {
      clearTimeout(playState.autoNextTimeout);
      playState.autoNextTimeout = null;
    }
    playState.index++;
    renderPlayQuestion();
  }

  function finishPlaySession() {
    stopAllTimers();
    const isSurv = playState.mode === 'survival';
    const total = playState.history.length;
    const firstTryCorrect = playState.history.filter((h) => h.isCorrect).length;
    const acc = total ? Math.round((firstTryCorrect / total) * 100) : 0;

    // Save completed session strictly under the current anonymous account
    if (total > 0) {
      recordAccountSession({
        type: isSurv ? 'survival' : 'practice',
        title: playState.label || (isSurv ? '🔥 Sinh Tồn Tốc Độ' : '⚡ Luyện tập'),
        correct: firstTryCorrect,
        total,
        accuracy: acc,
        maxCombo: playState.maxCombo,
        survivalScore: isSurv ? playState.survivalScore : 0,
        xpEarned: playState.sessionXP,
        items: playState.history.map((h) => ({
          qid: h.q.id,
          userOrigIdx: h.userOrigIdx,
          isCorrect: h.isCorrect,
        })),
      });
    }

    if (acc >= 75 || (isSurv && playState.survivalScore >= 800)) {
      SFX.victory();
      launchConfetti();
    }

    $('#result-emoji').textContent = isSurv ? '🔥' : acc >= 85 ? '🏆' : acc >= 60 ? '🎯' : '💪';
    $('#result-title').textContent = isSurv
      ? `Sinh Tồn Kết Thúc — ${playState.survivalScore.toLocaleString()} điểm!`
      : acc >= 85
      ? 'Xuất sắc! Bạn thuộc bài rất chắc!'
      : acc >= 60
      ? 'Khá tốt! Cố gắng thêm chút nữa nhé!'
      : 'Khởi động tốt! Hãy ôn lại các câu sai ngay!';
    $('#result-subtitle').textContent = isSurv
      ? `Kỷ lục cá nhân hiện tại: ${state.bestSurvival.toLocaleString()} điểm • Combo cao nhất: x${playState.maxCombo}`
      : `${playState.label} • Tỉ lệ đúng lần đầu: ${acc}%`;

    $('#result-stats-grid').innerHTML = isSurv
      ? `
        <div class="result-stat"><strong style="color:var(--amber)">${playState.survivalScore.toLocaleString()}</strong><span>Điểm Sinh tồn</span></div>
        <div class="result-stat"><strong style="color:var(--emerald)">${playState.correctCount}</strong><span>Câu đúng</span></div>
        <div class="result-stat"><strong style="color:#818cf8">x${playState.maxCombo}</strong><span>Combo tối đa</span></div>
        <div class="result-stat"><strong style="color:var(--cyan)">+${playState.sessionXP}</strong><span>XP nhận được</span></div>
      `
      : `
        <div class="result-stat"><strong style="color:var(--emerald)">${firstTryCorrect}/${total}</strong><span>Đúng lần đầu</span></div>
        <div class="result-stat"><strong style="color:#818cf8">${acc}%</strong><span>Độ chính xác</span></div>
        <div class="result-stat"><strong style="color:var(--amber)">x${playState.maxCombo}</strong><span>Combo tối đa</span></div>
        <div class="result-stat"><strong style="color:var(--cyan)">+${playState.sessionXP}</strong><span>XP nhận được</span></div>
      `;

    $('#result-chapter-breakdown').classList.add('hidden');

    const wrongItems = playState.history.filter((h) => !h.isCorrect).map((h) => h.q);
    $('#result-actions').innerHTML = `
      ${wrongItems.length > 0 ? `<button class="primary-btn" id="res-retry-wrong">🎯 Luyện lại ${wrongItems.length} câu vừa sai</button>` : ''}
      <button class="secondary-btn" id="res-open-lb">🏆 Xem Bảng Xếp Hạng</button>
      <button class="secondary-btn" id="res-play-again">🔄 Chơi lại lượt mới</button>
      <button class="secondary-btn" id="res-go-home">🏠 Về trang chủ</button>
    `;

    if ($('#res-retry-wrong')) {
      $('#res-retry-wrong').onclick = () => startPlaySession({
        mode: 'practice',
        label: '🎯 Luyện lại câu vừa sai',
        questions: shuffle(wrongItems),
      });
    }
    $('#res-open-lb').onclick = () => openLeaderboard(isSurv ? 'survival' : 'xp');
    $('#res-play-again').onclick = () => {
      if (isSurv) startSurvivalMode();
      else openPracticeSetup('all');
    };
    $('#res-go-home').onclick = () => showView('home');

    renderResultReview(playState.history);
    showView('result');
  }

  function renderResultReview(items) {
    if (!items || items.length === 0) {
      $('#result-review-section').classList.add('hidden');
      return;
    }
    $('#result-review-section').classList.remove('hidden');
    let filter = items.some((i) => !i.isCorrect) ? 'wrong' : 'all';

    function draw() {
      const wrongCount = items.filter((i) => !i.isCorrect).length;
      $('#review-filters').innerHTML = `
        <button class="filter-pill ${filter === 'wrong' ? 'active' : ''}" data-rf="wrong">Chỉ câu sai (${wrongCount})</button>
        <button class="filter-pill ${filter === 'all' ? 'active' : ''}" data-rf="all">Tất cả (${items.length})</button>
      `;
      $$('[data-rf]').forEach((b) => (b.onclick = () => { filter = b.dataset.rf; draw(); }));

      const visible = filter === 'wrong' ? items.filter((i) => !i.isCorrect) : items;
      if (visible.length === 0) {
        $('#result-review-list').innerHTML = `<p style="color:var(--emerald);font-weight:700;text-align:center">🎉 Tuyệt vời! Không có câu sai nào!</p>`;
        return;
      }
      $('#result-review-list').innerHTML = visible.map((it, idx) => {
        const ch = getChapterObj(it.q.chapter);
        const userTxt = it.userOrigIdx >= 0 ? it.q.options[it.userOrigIdx] : '(Chưa trả lời / Hết giờ)';
        return `
          <div class="review-item ${it.isCorrect ? 'rev-correct' : 'rev-wrong'}">
            <div class="q-meta-row" style="margin-bottom:6px">
              <span class="q-pill q-pill-chapter">${ch.short}</span>
              <span class="q-pill q-pill-source">${it.q.source === 'main' ? 'Đề chính' : 'Bổ sung'} #${it.q.number}</span>
              <span class="q-pill ${it.isCorrect ? 'q-pill-emerald' : 'q-pill-retry'}">${it.isCorrect ? '✅ Đúng' : '❌ Sai'}</span>
            </div>
            <div class="rev-q">${idx + 1}. ${escapeHtml(it.q.question)}</div>
            ${!it.isCorrect ? `<div class="rev-ans rev-ans-user-wrong">Bạn chọn: ${escapeHtml(userTxt)}</div>` : ''}
            <div class="rev-ans rev-ans-correct">Đáp án đúng: ${escapeHtml(it.q.options[it.q.answer])}</div>
          </div>
        `;
      }).join('');
    }
    draw();
  }

  // ==================== MOCK EXAM SIMULATOR ====================
  let examState = {
    questions: [], // { q, shuffledOpts }
    answers: {},   // idx -> origIdx
    flags: {},     // idx -> bool
    index: 0,
    totalSeconds: 0,
    leftSeconds: 0,
    timerInterval: null,
  };

  function pickBalancedQuestions(count, scope) {
    let pool = QUESTIONS;
    if (scope === 'main') pool = QUESTIONS.filter((q) => q.source === 'main');
    if (scope === 'supplement') pool = QUESTIONS.filter((q) => q.source === 'supplement');

    if (pool.length <= count) return shuffle(pool);

    // Balanced proportional sampling across all 6 chapters
    const byCh = {};
    CHAPTERS.forEach((c) => { byCh[c.id] = shuffle(pool.filter((q) => q.chapter === c.id)); });
    const selected = [];
    const basePerCh = Math.floor(count / CHAPTERS.length);
    CHAPTERS.forEach((c) => {
      selected.push(...byCh[c.id].splice(0, basePerCh));
    });
    const remainingPool = shuffle(Object.values(byCh).flat());
    while (selected.length < count && remainingPool.length) {
      selected.push(remainingPool.pop());
    }
    return shuffle(selected);
  }

  function startExam(count, mins, scope) {
    stopAllTimers();
    const chosen = pickBalancedQuestions(count, scope);
    examState = {
      questions: chosen.map((q) => ({ q, shuffledOpts: buildDisplayOptions(q) })),
      answers: {},
      flags: {},
      index: 0,
      totalSeconds: mins * 60,
      leftSeconds: mins * 60,
      timerInterval: null,
    };

    showView('exam');
    renderExamUI();
    updateExamTimer();
    examState.timerInterval = setInterval(() => {
      examState.leftSeconds--;
      updateExamTimer();
      if (examState.leftSeconds <= 0) {
        clearInterval(examState.timerInterval);
        examState.timerInterval = null;
        showToast('⏱️ Đã hết thời gian làm bài! Hệ thống tự động nộp bài.');
        submitExam();
      }
    }, 1000);
  }

  function updateExamTimer() {
    const m = Math.floor(Math.max(0, examState.leftSeconds) / 60);
    const s = Math.max(0, examState.leftSeconds) % 60;
    const el = $('#exam-timer');
    el.textContent = `⏱️ ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    el.classList.toggle('urgent', examState.leftSeconds <= 180);
  }

  function renderExamUI() {
    const total = examState.questions.length;
    const idx = examState.index;
    const item = examState.questions[idx];
    const q = item.q;
    const ch = getChapterObj(q.chapter);
    const answeredCount = Object.keys(examState.answers).length;

    $('#exam-answered-txt').textContent = `Đã làm: ${answeredCount} / ${total}`;
    $('#exam-q-num').textContent = `Câu ${idx + 1} / ${total}`;
    $('#exam-q-chapter').textContent = `${ch.icon} ${ch.short}`;
    $('#btn-exam-flag').classList.toggle('flagged', !!examState.flags[idx]);
    $('#btn-exam-flag').textContent = examState.flags[idx] ? '🚩 Đã đánh dấu' : '🚩 Đánh dấu xem lại';
    $('#exam-q-text').innerHTML = formatQuestionText(q.question);

    const pickedOrig = examState.answers[idx];
    $('#exam-options-list').innerHTML = item.shuffledOpts.map((opt, i) => `
      <button class="option-btn ${pickedOrig === opt.origIdx ? 'selected' : ''}" data-eopt="${opt.origIdx}">
        <span class="opt-key">${LETTERS[i]}</span>
        <span class="opt-body">${escapeHtml(opt.text)}</span>
      </button>
    `).join('');

    $$('#exam-options-list .option-btn').forEach((b) => {
      b.onclick = () => {
        examState.answers[idx] = Number(b.dataset.eopt);
        renderExamUI();
      };
    });

    $('#btn-exam-prev').disabled = idx === 0;
    $('#btn-exam-next').textContent = idx === total - 1 ? 'Nộp bài ✓' : 'Câu tiếp theo →';

    // Navigator Grid
    $('#exam-grid').innerHTML = examState.questions.map((_, i) => {
      const cls = [
        'exam-cell',
        examState.answers[i] !== undefined ? 'answered' : '',
        examState.flags[i] ? 'flagged' : '',
        i === idx ? 'current' : '',
      ].filter(Boolean).join(' ');
      return `<button class="${cls}" data-ejump="${i}">${i + 1}</button>`;
    }).join('');
    $$('[data-ejump]').forEach((b) => {
      b.onclick = () => { examState.index = Number(b.dataset.ejump); renderExamUI(); };
    });
  }

  function submitExam() {
    stopAllTimers();
    const total = examState.questions.length;
    let correct = 0;
    const chPerf = {};
    CHAPTERS.forEach((c) => { chPerf[c.id] = { correct: 0, total: 0 }; });

    const reviewItems = examState.questions.map((item, i) => {
      const q = item.q;
      const userOrigIdx = examState.answers[i] !== undefined ? examState.answers[i] : -1;
      const isCorrect = userOrigIdx === q.answer;
      chPerf[q.chapter].total++;
      const prog = getQProg(q.id);
      state.totalAnswered++;
      if (isCorrect) {
        correct++;
        chPerf[q.chapter].correct++;
        state.totalCorrect++;
        prog.correct++;
        prog.streak++;
        if (prog.wrong === 0 || prog.streak >= 2) {
          prog.mastered = true;
          prog.needsReview = false;
        }
      } else {
        prog.wrong++;
        prog.streak = 0;
        prog.mastered = false;
        prog.needsReview = true;
      }
      return { q, userOrigIdx, isCorrect };
    });

    const score10 = ((correct / total) * 10).toFixed(2);
    const numScore = Number(score10);
    if (numScore > (state.bestExam || 0)) state.bestExam = numScore;
    const grade = numScore >= 8.5 ? 'A' : numScore >= 8.0 ? 'B+' : numScore >= 7.0 ? 'B' : numScore >= 6.5 ? 'C+' : numScore >= 5.5 ? 'C' : numScore >= 4.0 ? 'D' : 'F';
    const usedSec = examState.totalSeconds - Math.max(0, examState.leftSeconds);
    const usedStr = `${Math.floor(usedSec / 60)}p ${usedSec % 60}s`;
    const earnedXp = correct * 12;
    addXP(earnedXp);

    // Save this completed mock exam strictly under the active anonymous account
    recordAccountSession({
      type: 'exam',
      title: `📝 Đề Thi Thử ${total} câu`,
      correct,
      total,
      accuracy: total ? Math.round((correct / total) * 100) : 0,
      score10: numScore,
      grade,
      durationSec: usedSec,
      xpEarned: earnedXp,
      items: reviewItems.map((r) => ({
        qid: r.q.id,
        userOrigIdx: r.userOrigIdx,
        isCorrect: r.isCorrect,
      })),
    });

    if (numScore >= 8.0) {
      SFX.victory();
      launchConfetti();
    }

    $('#result-emoji').textContent = numScore >= 8.5 ? '🎓' : numScore >= 7.0 ? '🎉' : numScore >= 5.0 ? '📘' : '🔥';
    $('#result-title').textContent = `Điểm Thi Thử: ${score10} / 10 (Xếp loại ${grade})`;
    $('#result-subtitle').textContent = numScore >= 8.5
      ? 'Xuất sắc! Với phong độ này bạn hoàn toàn tự tin đạt A cuối kỳ!'
      : numScore >= 6.5
      ? 'Khá ổn! Hãy xem bảng phân tích chương yếu bên dưới để kéo điểm lên A.'
      : 'Cần ôn thêm các chương điểm thấp bên dưới để chắc chắn qua môn điểm cao!';

    $('#result-stats-grid').innerHTML = `
      <div class="result-stat"><strong style="color:var(--emerald)">${score10}</strong><span>Điểm hệ 10 (${grade})</span></div>
      <div class="result-stat"><strong style="color:#818cf8">${correct}/${total}</strong><span>Số câu đúng</span></div>
      <div class="result-stat"><strong style="color:var(--amber)">${usedStr}</strong><span>Thời gian làm</span></div>
      <div class="result-stat"><strong style="color:var(--cyan)">+${earnedXp}</strong><span>XP nhận được</span></div>
    `;

    // Chapter Breakdown
    let weakestCh = null;
    let lowestPct = 101;
    const rowsHtml = CHAPTERS.map((c) => {
      const p = chPerf[c.id];
      if (p.total === 0) return '';
      const pct = Math.round((p.correct / p.total) * 100);
      if (pct < lowestPct) { lowestPct = pct; weakestCh = c; }
      const color = pct >= 80 ? 'var(--emerald)' : pct >= 55 ? 'var(--amber)' : 'var(--rose)';
      return `
        <div class="bd-row">
          <span><strong>${c.icon} ${c.short}</strong></span>
          <div class="bd-bar"><div class="bd-fill" style="width:${pct}%;background:${color}"></div></div>
          <span style="text-align:right;font-weight:700;color:${color}">${p.correct}/${p.total} (${pct}%)</span>
        </div>
      `;
    }).join('');

    const bd = $('#result-chapter-breakdown');
    bd.innerHTML = `<h3>📊 Phân tích kết quả theo từng Chương</h3>${rowsHtml}`;
    bd.classList.remove('hidden');

    const wrongQs = reviewItems.filter((r) => !r.isCorrect).map((r) => r.q);
    $('#result-actions').innerHTML = `
      ${wrongQs.length > 0 ? `<button class="primary-btn" id="res-exam-wrong">🎯 Ôn ngay ${wrongQs.length} câu làm sai</button>` : ''}
      ${weakestCh && lowestPct < 85 ? `<button class="secondary-btn" id="res-weak-ch">📚 Luyện ${weakestCh.short} (yếu nhất: ${lowestPct}%)</button>` : ''}
      <button class="secondary-btn" id="res-exam-lb">🏆 Xem Bảng Vàng</button>
      <button class="secondary-btn" id="res-new-exam">📝 Thi đề mới</button>
      <button class="secondary-btn" id="res-home-btn">🏠 Trang chủ</button>
    `;
    if ($('#res-exam-wrong')) {
      $('#res-exam-wrong').onclick = () => startPlaySession({ mode: 'practice', label: '🎯 Ôn câu sai từ đề thi thử', questions: shuffle(wrongQs) });
    }
    if ($('#res-weak-ch')) {
      $('#res-weak-ch').onclick = () => openPracticeSetup(weakestCh.id);
    }
    $('#res-exam-lb').onclick = () => openLeaderboard('exam');
    $('#res-new-exam').onclick = () => openExamSetup();
    $('#res-home-btn').onclick = () => showView('home');

    renderResultReview(reviewItems);
    showView('result');
  }

  // ==================== FLASHCARD ENGINE ====================
  let fcState = {
    deck: [],
    index: 0,
    flipped: false,
  };

  function populateChapterSelect(selectEl, allLabel) {
    selectEl.innerHTML = `<option value="all">${allLabel}</option>` +
      CHAPTERS.map((c) => `<option value="${c.id}">${c.icon} ${c.short}: ${c.name}</option>`).join('');
  }

  function openFlashcards(chapter = 'all', status = 'all') {
    populateChapterSelect($('#fc-filter-chapter'), 'Tất cả 6 chương (300 câu)');
    $('#fc-filter-chapter').value = chapter;
    $('#fc-filter-status').value = status;
    buildFlashcardDeck();
    showView('flashcard');
  }

  function buildFlashcardDeck(doShuffle = false) {
    const ch = $('#fc-filter-chapter').value;
    const stFilter = $('#fc-filter-status').value;
    let list = QUESTIONS.filter((q) => {
      if (ch !== 'all' && q.chapter !== Number(ch)) return false;
      const st = getQStatus(q.id);
      if (stFilter === 'unmastered' && st === 'mastered') return false;
      if (stFilter === 'wrong' && st !== 'wrong') return false;
      if (stFilter === 'bookmarked' && !state.bookmarks[q.id]) return false;
      return true;
    });
    if (doShuffle || state.settings.shuffleQs) list = shuffle(list);
    fcState = { deck: list, index: 0, flipped: false };
    renderFlashcard();
  }

  function renderFlashcard() {
    const total = fcState.deck.length;
    if (total === 0) {
      $('#fc-counter').textContent = '0 thẻ';
      $('#fc-progress-fill').style.width = '0%';
      $('#fc-question').textContent = 'Không có thẻ nào khớp bộ lọc này! Hãy thử chọn bộ lọc khác.';
      $('#fc-front-opts').classList.add('hidden');
      $('#fc-card').classList.remove('flipped');
      $('#btn-fc-flip').classList.add('hidden');
      $('#fc-rate-row').classList.add('hidden');
      return;
    }

    if (fcState.index >= total) {
      SFX.victory();
      launchConfetti();
      showToast('🎉 Bạn đã lật hết bộ thẻ Flashcard này!');
      fcState.index = 0;
    }

    const q = fcState.deck[fcState.index];
    const ch = getChapterObj(q.chapter);
    const vis = VISUALS.chapters[q.chapter] || {};
    fcState.flipped = false;
    $('#fc-card').classList.remove('flipped');
    $('#btn-fc-flip').classList.remove('hidden');
    $('#fc-rate-row').classList.add('hidden');

    $('#fc-art-img').src = vis.image || '';
    $('#fc-counter').textContent = `Thẻ ${fcState.index + 1} / ${total}`;
    $('#fc-progress-fill').style.width = `${Math.round(((fcState.index + 1) / total) * 100)}%`;
    $('#fc-chapter-pill').textContent = `${ch.icon} ${ch.short}`;
    const srcText = `${q.source === 'main' ? 'Đề chính' : 'Bổ sung'} #${q.number}`;
    $('#fc-source-pill').textContent = srcText;
    $('#fc-back-source').textContent = srcText;

    const st = getQStatus(q.id);
    const stMap = { new: '🆕 Mới', learning: '📘 Đang ôn', mastered: '✅ Đã thuộc', wrong: '⚠️ Hay sai' };
    $('#fc-status-pill').textContent = stMap[st];

    const isBm = !!state.bookmarks[q.id];
    $('#btn-fc-bookmark').textContent = isBm ? '★' : '☆';
    $('#btn-fc-bookmark').classList.toggle('active', isBm);

    $('#fc-question').innerHTML = formatQuestionText(q.question);
    $('#fc-q-mini').textContent = q.question;
    $('#fc-answer-box').textContent = q.options[q.answer];

    const fcTipText = VISUALS.matchTipForQuestion ? VISUALS.matchTipForQuestion(q) : '';
    const fcTipBox = $('#fc-tip-box');
    if (fcTipText) {
      fcTipBox.textContent = fcTipText;
      fcTipBox.classList.remove('hidden');
    } else {
      fcTipBox.classList.add('hidden');
    }

    const matchedDiag = VISUALS.matchDiagramForQuestion(q);
    const fcDiag = $('#fc-mini-diagram');
    if (matchedDiag) {
      fcDiag.innerHTML = `<div class="diagram-title">${matchedDiag.title}</div>${matchedDiag.svg}`;
      fcDiag.classList.remove('hidden');
    } else {
      fcDiag.classList.add('hidden');
    }

    const showOpts = $('#fc-show-opts').checked;
    const optsEl = $('#fc-front-opts');
    optsEl.classList.toggle('hidden', !showOpts);
    if (showOpts) {
      const disp = buildDisplayOptions(q);
      optsEl.innerHTML = disp.map((o, i) => `<li><strong>${LETTERS[i]}.</strong> ${escapeHtml(o.text)}</li>`).join('');
    }
  }

  function flipFlashcard() {
    if (fcState.deck.length === 0) return;
    fcState.flipped = !fcState.flipped;
    $('#fc-card').classList.toggle('flipped', fcState.flipped);
    $('#btn-fc-flip').classList.toggle('hidden', fcState.flipped);
    $('#fc-rate-row').classList.toggle('hidden', !fcState.flipped);
    SFX.flip();
  }

  function rateFlashcard(known) {
    if (fcState.deck.length === 0) return;
    const q = fcState.deck[fcState.index];
    const prog = getQProg(q.id);
    if (known) {
      prog.correct++;
      prog.streak++;
      prog.mastered = true;
      prog.needsReview = false;
      addXP(10);
      SFX.correct(2);
    } else {
      prog.wrong++;
      prog.streak = 0;
      prog.mastered = false;
      prog.needsReview = true;
      saveState();
      // Put card back 3 slots later
      const insertAt = Math.min(fcState.deck.length, fcState.index + 4);
      fcState.deck.splice(insertAt, 0, q);
      SFX.wrong();
    }
    fcState.index++;
    renderFlashcard();
  }

  // ==================== ANONYMOUS PROFILE & LEADERBOARD ====================
  let activeLbTab = 'xp';
  let selectedProfileAvatar = '🦊';

  function openProfileModal() {
    const prof = state.profile;
    selectedProfileAvatar = prof.avatar || '🦊';
    $('#prof-preview-avatar').textContent = selectedProfileAvatar;
    $('#prof-code').textContent = `#${prof.code}`;
    $('#prof-nickname-input').value = prof.nickname;

    const avatars = LB ? LB.AVATARS : ['🦊', '🦉', '🐼', '🐱', '🦁', '🐸'];
    $('#prof-avatar-grid').innerHTML = avatars.map((av) => `
      <button type="button" class="avatar-opt ${av === selectedProfileAvatar ? 'selected' : ''}" data-av="${av}">${av}</button>
    `).join('');
    $$('[data-av]').forEach((b) => {
      b.onclick = () => {
        selectedProfileAvatar = b.dataset.av;
        $('#prof-preview-avatar').textContent = selectedProfileAvatar;
        $$('[data-av]').forEach((x) => x.classList.toggle('selected', x.dataset.av === selectedProfileAvatar));
      };
    });

    renderProfileSwitchList();
    $('#profile-modal').classList.remove('hidden');
  }

  function closeProfileModal() {
    $('#profile-modal').classList.add('hidden');
  }

  function renderProfileSwitchList() {
    if (!LB) return;
    const profiles = LB.getLocalProfilesList();
    $('#prof-switch-list').innerHTML = profiles.map((p) => {
      const isActive = p.uid === state.profile.uid;
      const sCount = p.sessionsCount || 0;
      return `
        <div class="prof-switch-row">
          <button type="button" class="prof-switch-item ${isActive ? 'active' : ''}" data-switch-uid="${p.uid}">
            <span>${p.avatar} <strong>${escapeHtml(p.nickname)}</strong></span>
            <span style="color:var(--text-muted);font-size:11.5px">${sCount} bài • ${p.xp} XP ${isActive ? '✓' : '→'}</span>
          </button>
          ${!isActive ? `<button type="button" class="prof-del-btn" data-del-uid="${p.uid}" title="Xóa tài khoản này khỏi máy">🗑️</button>` : ''}
        </div>
      `;
    }).join('');
    $$('[data-switch-uid]').forEach((b) => {
      b.onclick = () => {
        const uid = b.dataset.switchUid;
        if (uid === state.profile.uid) return;
        stopAllTimers();
        state = loadState(uid);
        localStorage.setItem(ACTIVE_UID_KEY, uid);
        applyTheme();
        updateTopbarHUD();
        closeProfileModal();
        if (currentView === 'history') renderHistory();
        else if (currentView === 'leaderboard') renderLeaderboard();
        else if (currentView === 'bank') renderBank();
        else if (currentView === 'flashcard') buildFlashcardDeck();
        else showView('home');
        showToast(`🎭 Đã chuyển sang tài khoản: ${state.profile.avatar} ${state.profile.nickname}`);
      };
    });
    $$('[data-del-uid]').forEach((b) => {
      b.onclick = () => {
        const uid = b.dataset.delUid;
        if (!confirm('Xóa hoàn toàn tài khoản ẩn danh này và lịch sử bài làm của nó trên máy này?')) return;
        localStorage.removeItem(storageKeyFor(uid));
        LB.removeLocalProfile(uid);
        renderProfileSwitchList();
        if (currentView === 'leaderboard') renderLeaderboard();
        showToast('🗑️ Đã xóa tài khoản ẩn danh phụ.');
      };
    });
  }

  // ==================== PER-ACCOUNT SAVED SESSION HISTORY ====================
  let activeHistTab = 'all';

  function formatDateTime(ts) {
    const d = new Date(ts || Date.now());
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${dd}/${mm} • ${hh}:${mi}`;
  }

  function openHistory(tab = 'all') {
    activeHistTab = tab;
    showView('history');
    renderHistory();
  }

  function renderHistory() {
    $$('[data-htab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.htab === activeHistTab);
      b.onclick = () => {
        activeHistTab = b.dataset.htab;
        renderHistory();
      };
    });

    const prof = state.profile;
    const allSessions = (state.sessions || []).filter((s) => !s.accountUid || s.accountUid === prof.uid);
    const filtered = activeHistTab === 'all' ? allSessions : allSessions.filter((s) => s.type === activeHistTab);

    $('#hist-account-banner').innerHTML = `
      <div class="lb-my-left">
        <span style="font-size:32px">${prof.avatar}</span>
        <div>
          <strong style="font-size:15px">${escapeHtml(prof.nickname)} <span class="lb-me-tag">#${prof.code}</span></strong>
          <div style="font-size:12px;color:var(--text-muted)">Chỉ hiển thị riêng các bài đã làm của tài khoản này • Đã thuộc ${countMastered()}/300 câu</div>
        </div>
      </div>
      <div class="lb-my-score">${allSessions.length} bài đã lưu</div>
    `;

    if (filtered.length === 0) {
      $('#history-list').innerHTML = `
        <div style="text-align:center;padding:34px 16px;color:var(--text-muted)">
          <div style="font-size:38px;margin-bottom:8px">📜</div>
          <strong>Tài khoản ${escapeHtml(prof.nickname)} chưa có bài làm nào ở mục này.</strong>
          <p style="font-size:13px;margin:6px 0 16px">Hoàn thành 1 lượt Chinh phục, Sinh tồn hoặc Thi thử để hệ thống tự động lưu lại theo đúng tài khoản của bạn!</p>
          <button class="primary-btn sm-btn" id="btn-hist-start-now">⚡ Làm bài ngay</button>
        </div>
      `;
      if ($('#btn-hist-start-now')) $('#btn-hist-start-now').onclick = () => openPracticeSetup('all');
      return;
    }

    const typeLabels = {
      exam: { text: '📝 Thi thử', cls: 'q-pill-emerald' },
      practice: { text: '⚡ Luyện tập', cls: 'q-pill-chapter' },
      survival: { text: '🔥 Sinh tồn', cls: 'q-pill-retry' },
    };

    $('#history-list').innerHTML = filtered.map((s) => {
      const tl = typeLabels[s.type] || typeLabels.practice;
      const wrongCount = (s.items || []).filter((i) => !i.isCorrect).length;
      const mainScore = s.type === 'exam'
        ? `${Number(s.score10 || 0).toFixed(2)}/10`
        : s.type === 'survival'
        ? `${Number(s.survivalScore || 0).toLocaleString()}đ`
        : `${s.accuracy}%`;
      const subScore = s.type === 'exam'
        ? `Xếp loại ${s.grade || ''} • ${s.correct}/${s.total}`
        : `${s.correct}/${s.total} đúng • +${s.xpEarned || 0} XP`;
      const durTxt = s.durationSec ? ` • ⏱️ ${Math.floor(s.durationSec / 60)}p ${s.durationSec % 60}s` : '';

      return `
        <div class="history-card">
          <div class="hist-left">
            <div class="hist-meta">
              <span class="q-pill ${tl.cls}">${tl.text}</span>
              <span class="hist-date">🕒 ${formatDateTime(s.timestamp)}${durTxt}</span>
            </div>
            <div class="hist-title">${escapeHtml(s.title)}</div>
            <div class="hist-sub">Đúng ${s.correct}/${s.total} câu (${s.accuracy}%)${wrongCount > 0 ? ` • ${wrongCount} câu sai` : ' • Hoàn hảo!'}</div>
          </div>
          <div class="hist-right">
            <div class="hist-score-badge">
              <strong>${mainScore}</strong>
              <small>${subScore}</small>
            </div>
            <div class="hist-actions">
              <button class="secondary-btn sm-btn" data-hist-view="${s.id}">👁️ Xem lại</button>
              ${wrongCount > 0 ? `<button class="primary-btn sm-btn" data-hist-retry="${s.id}">🎯 Ôn ${wrongCount} câu sai</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    $$('[data-hist-view]').forEach((b) => {
      b.onclick = () => {
        const sess = allSessions.find((x) => x.id === b.dataset.histView);
        if (sess) openSavedSessionReview(sess);
      };
    });
    $$('[data-hist-retry]').forEach((b) => {
      b.onclick = () => {
        const sess = allSessions.find((x) => x.id === b.dataset.histRetry);
        if (!sess) return;
        const qMap = new Map(QUESTIONS.map((q) => [q.id, q]));
        const wrongQs = (sess.items || []).filter((i) => !i.isCorrect).map((i) => qMap.get(i.qid)).filter(Boolean);
        if (wrongQs.length > 0) {
          startPlaySession({ mode: 'practice', label: `🎯 Ôn câu sai (${sess.title})`, questions: shuffle(wrongQs) });
        }
      };
    });
  }

  function openSavedSessionReview(sess) {
    const qMap = new Map(QUESTIONS.map((q) => [q.id, q]));
    const resolvedItems = (sess.items || [])
      .map((it) => {
        const q = qMap.get(it.qid);
        return q ? { q, userOrigIdx: it.userOrigIdx, isCorrect: it.isCorrect } : null;
      })
      .filter(Boolean);

    $('#result-emoji').textContent = sess.type === 'exam' ? '📝' : sess.type === 'survival' ? '🔥' : '⚡';
    $('#result-title').textContent = `Xem lại: ${sess.title}`;
    $('#result-subtitle').textContent = `Tài khoản: ${state.profile.avatar} ${state.profile.nickname} • Làm lúc ${formatDateTime(sess.timestamp)}`;

    $('#result-stats-grid').innerHTML = sess.type === 'exam'
      ? `
        <div class="result-stat"><strong style="color:var(--emerald)">${Number(sess.score10 || 0).toFixed(2)}</strong><span>Điểm hệ 10 (${sess.grade || ''})</span></div>
        <div class="result-stat"><strong style="color:#818cf8">${sess.correct}/${sess.total}</strong><span>Số câu đúng</span></div>
        <div class="result-stat"><strong style="color:var(--amber)">${sess.accuracy}%</strong><span>Độ chính xác</span></div>
        <div class="result-stat"><strong style="color:var(--cyan)">+${sess.xpEarned || 0}</strong><span>XP nhận được</span></div>
      `
      : `
        <div class="result-stat"><strong style="color:var(--emerald)">${sess.correct}/${sess.total}</strong><span>Số câu đúng</span></div>
        <div class="result-stat"><strong style="color:#818cf8">${sess.accuracy}%</strong><span>Độ chính xác</span></div>
        <div class="result-stat"><strong style="color:var(--amber)">${sess.type === 'survival' ? (sess.survivalScore || 0).toLocaleString() : 'x' + (sess.maxCombo || 0)}</strong><span>${sess.type === 'survival' ? 'Điểm Sinh tồn' : 'Combo tối đa'}</span></div>
        <div class="result-stat"><strong style="color:var(--cyan)">+${sess.xpEarned || 0}</strong><span>XP nhận được</span></div>
      `;

    $('#result-chapter-breakdown').classList.add('hidden');
    const wrongQs = resolvedItems.filter((r) => !r.isCorrect).map((r) => r.q);
    $('#result-actions').innerHTML = `
      <button class="secondary-btn" id="res-back-history">← Quay lại Lịch sử bài làm</button>
      ${wrongQs.length > 0 ? `<button class="primary-btn" id="res-hist-retry">🎯 Ôn lại ${wrongQs.length} câu sai của bài này</button>` : ''}
      <button class="secondary-btn" id="res-hist-home">🏠 Trang chủ</button>
    `;
    $('#res-back-history').onclick = () => openHistory(activeHistTab);
    if ($('#res-hist-retry')) {
      $('#res-hist-retry').onclick = () => startPlaySession({ mode: 'practice', label: `🎯 Ôn câu sai (${sess.title})`, questions: shuffle(wrongQs) });
    }
    $('#res-hist-home').onclick = () => showView('home');

    renderResultReview(resolvedItems);
    showView('result');
  }

  function openLeaderboard(tab = 'xp') {
    activeLbTab = tab;
    syncProfileToLeaderboard();
    showView('leaderboard');
    renderLeaderboard();
  }

  async function renderLeaderboard() {
    $$('[data-lbtab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.lbtab === activeLbTab);
      b.onclick = () => {
        activeLbTab = b.dataset.lbtab;
        renderLeaderboard();
      };
    });

    const includeBots = $('#lb-show-bots').checked;
    const res = LB ? await LB.fetchRankings(activeLbTab, includeBots) : { mode: 'local', rows: [] };
    const isCloud = res.mode === 'cloud';

    const pill = $('#lb-mode-pill');
    pill.classList.toggle('is-cloud', isCloud);
    pill.textContent = isCloud
      ? '🌐 Bảng Xếp Hạng Online Real-time (Toàn lớp)'
      : '💻 Bảng xếp hạng cục bộ (Sẵn sàng nối Firebase để đồng bộ toàn lớp)';
    $('#lb-bots-toggle-wrap').classList.toggle('hidden', isCloud);

    const myUid = (isCloud && LB.getCloudUid()) ? LB.getCloudUid() : state.profile.uid;
    const formatMetric = (row) => {
      if (activeLbTab === 'survival') return `${(Number(row.bestSurvival) || 0).toLocaleString()} điểm`;
      if (activeLbTab === 'exam') return `${(Number(row.bestExam) || 0).toFixed(2)} / 10`;
      return `${(Number(row.xp) || 0).toLocaleString()} XP`;
    };

    const myIdx = res.rows.findIndex((r) => r.uid === myUid);
    const myRow = myIdx >= 0 ? res.rows[myIdx] : {
      avatar: state.profile.avatar,
      nickname: state.profile.nickname,
      xp: state.xp,
      mastered: countMastered(),
      bestSurvival: state.bestSurvival,
      bestExam: state.bestExam || 0,
    };

    $('#lb-my-banner').innerHTML = `
      <div class="lb-my-left">
        <span class="lb-my-rank">${myIdx >= 0 ? `#${myIdx + 1}` : '—'}</span>
        <span style="font-size:32px">${myRow.avatar}</span>
        <div>
          <strong style="font-size:15px">${escapeHtml(myRow.nickname)} <span class="lb-me-tag">Bạn</span></strong>
          <div style="font-size:12px;color:var(--text-muted)">Đã thuộc ${myRow.mastered}/300 câu • ${getRank(myRow.xp).icon} ${getRank(myRow.xp).name}</div>
        </div>
      </div>
      <div class="lb-my-score">${formatMetric(myRow)}</div>
    `;

    // Podium Top 3
    const medals = ['🥇', '🥈', '🥉'];
    const top3 = res.rows.slice(0, 3);
    $('#lb-podium').innerHTML = top3.map((r, i) => `
      <div class="podium-slot rank-${i + 1}">
        <div class="podium-medal">${medals[i]}</div>
        <div class="podium-avatar">${r.avatar || '🦊'}</div>
        <div class="podium-name">
          ${escapeHtml(r.nickname)}
          ${r.uid === myUid ? '<span class="lb-me-tag">Bạn</span>' : ''}
          ${r.isBot ? '<span class="lb-bot-tag">Mẫu</span>' : ''}
        </div>
        <div class="podium-val">${formatMetric(r)}</div>
        <div class="podium-sub">Thuộc ${r.mastered || 0}/300 câu</div>
      </div>
    `).join('');

    // Remaining Ranked List
    const rest = res.rows.slice(3);
    if (rest.length === 0) {
      $('#lb-table').innerHTML = res.rows.length <= 3
        ? `<p style="text-align:center;color:var(--text-muted);font-size:13px;padding:12px">Bật "Hiện đối thủ mẫu" hoặc mời bạn bè tạo tài khoản ẩn danh để cùng đua Top!</p>`
        : '';
    } else {
      $('#lb-table').innerHTML = rest.map((r, i) => {
        const pos = i + 4;
        const isMe = r.uid === myUid;
        const rk = getRank(r.xp || 0);
        return `
          <div class="lb-row ${isMe ? 'is-me' : ''}">
            <span class="lb-pos">#${pos}</span>
            <span class="lb-av">${r.avatar || '🦊'}</span>
            <div class="lb-user">
              <strong>
                ${escapeHtml(r.nickname)}
                ${isMe ? '<span class="lb-me-tag">Bạn</span>' : ''}
                ${r.isBot ? '<span class="lb-bot-tag">Mẫu</span>' : ''}
              </strong>
              <small>${rk.icon} ${rk.name} • Đã thuộc ${r.mastered || 0}/300 câu</small>
            </div>
            <span class="lb-metric">${formatMetric(r)}</span>
          </div>
        `;
      }).join('');
    }
  }

  // ==================== EXAM TIPS & MNEMONICS VIEW ====================
  let activeTipTab = 'mnemonics';

  function openTips(tab = 'mnemonics') {
    activeTipTab = tab;
    renderTipsView();
    showView('tips');
  }

  function renderTipsView() {
    $$('[data-tiptab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tiptab === activeTipTab);
      b.onclick = () => {
        activeTipTab = b.dataset.tiptab;
        renderTipsView();
      };
    });

    const container = $('#tips-content');
    if (activeTipTab === 'mnemonics') {
      container.innerHTML = `
        <div class="tips-grid">
          <div class="tip-card">
            <div class="tip-card-head"><h3>📘 Chương 1: Nền tảng KTCT</h3><span class="q-pill q-pill-chapter">50 câu</span></div>
            <div class="tip-chant">✨ "Nhận – Thực – Tư – Phương" • "Thương (Lưu thông) → Nông (Đất) → Anh (Sản xuất)"</div>
            <ul class="tip-bullets">
              <li><strong>4 chức năng:</strong> Nhận thức, Thực tiễn, Tư tưởng, Phương pháp luận (gặp <em>Xã hội / Bản thể luận</em> là đáp án <strong>SAI</strong>!).</li>
              <li><strong>Phương pháp đặc thù nhất:</strong> Trừu tượng hóa khoa học.</li>
              <li><strong>"Hòn đá tảng" của C. Mác:</strong> Học thuyết Giá trị thặng dư.</li>
              <li><strong>Thuật ngữ KTCT đầu tiên:</strong> A. Montchrétien (<em>Chuyên luận về KTCT</em>).</li>
            </ul>
          </div>

          <div class="tip-card">
            <div class="tip-card-head"><h3>⚖️ Chương 2: Hàng hóa & Thị trường</h3><span class="q-pill q-pill-chapter">50 câu</span></div>
            <div class="tip-chant">✨ "Cụ – Sử | Trừu – Trị" • "Năng GIẢM — Cường KHÔNG ĐỔI"</div>
            <ul class="tip-bullets">
              <li><strong>Lao động Cụ thể</strong> → Giá trị <strong>Sử dụng</strong>; <strong>Lao động Trừu tượng</strong> → Giá <strong>Trị</strong>.</li>
              <li><strong>Năng suất ↑</strong> → Giá trị 1 SP <strong>giảm</strong> (tổng không đổi). <strong>Cường độ ↑</strong> → Giá trị 1 SP <strong>không đổi</strong> (tổng tăng).</li>
              <li><strong>Quy luật cơ bản nhất:</strong> Quy luật giá trị (giá cả xoay quanh giá trị).</li>
              <li><strong>5 chức năng tiền:</strong> Thước đo • Lưu thông • Cất trữ • Thanh toán • Tiền tệ thế giới.</li>
            </ul>
          </div>

          <div class="tip-card">
            <div class="tip-card-head"><h3>💎 Chương 3: Giá trị thặng dư</h3><span class="q-pill q-pill-chapter">50 câu</span></div>
            <div class="tip-chant">✨ "Chìa khóa = Sức lao động" • "Chỉ v đẻ ra m" • "G = c + v + m"</div>
            <ul class="tip-bullets">
              <li><strong>Giản đơn:</strong> H – T – H. <strong>Tư bản:</strong> T – H – T' (với T' = T + Δt).</li>
              <li><strong>m Tuyệt đối:</strong> Kéo dài ngày LĐ. <strong>m Tương đối:</strong> Tăng NSLĐ xã hội (rút ngắn t).</li>
              <li><strong>m Siêu ngạch:</strong> Tăng NSLĐ cá biệt (tạm thời từng DN, biến tướng của m tương đối).</li>
              <li><strong>Nguồn gốc Lợi nhuận, Lợi tức, Địa tô:</strong> Đều từ Giá trị thặng dư (m).</li>
            </ul>
          </div>

          <div class="tip-card">
            <div class="tip-card-head"><h3>🏛️ Chương 4: Cạnh tranh & Độc quyền</h3><span class="q-pill q-pill-chapter">50 câu</span></div>
            <div class="tip-chant">✨ "Ca – Syn – Trút – Con – Cơn" • "Tự do = Hàng hóa | Độc quyền = Tư bản"</div>
            <ul class="tip-bullets">
              <li><strong>Cartel:</strong> Thỏa thuận giá/thị phần → <strong>Syndicate:</strong> Chung mua-bán → <strong>Trust:</strong> Chung cả SX & tài chính.</li>
              <li><strong>Consortium:</strong> Liên kết dọc nhiều ngành • <strong>Concern:</strong> Đa ngành toàn cầu.</li>
              <li><strong>Độc quyền KHÔNG thủ tiêu cạnh tranh</strong> (ngược lại làm cạnh tranh gay gắt hơn!).</li>
              <li><strong>Tư bản tài chính:</strong> Dung hợp độc quyền công nghiệp + độc quyền ngân hàng.</li>
            </ul>
          </div>

          <div class="tip-card">
            <div class="tip-card-head"><h3>🇻🇳 Chương 5: KTTT XHCN ở Việt Nam</h3><span class="q-pill q-pill-chapter">50 câu</span></div>
            <div class="tip-chant">✨ "Nhà nước Chủ đạo • Tư nhân Động lực • Đảng lãnh đạo"</div>
            <ul class="tip-bullets">
              <li><strong>Mục tiêu cốt lõi:</strong> Dân giàu, nước mạnh, dân chủ, <strong>công bằng</strong>, văn minh.</li>
              <li><strong>DNNN tập trung:</strong> Lĩnh vực then chốt, thiết yếu, quốc phòng – an ninh (KHÔNG thôn tính thành phần khác).</li>
              <li><strong>Lợi ích kinh tế:</strong> Người LĐ = Tiền công (Công đoàn bảo vệ); Chủ DN = Lợi nhuận.</li>
              <li><strong>Chủ thể điều hòa chính:</strong> Nhà nước (qua pháp luật, thuế, chính sách).</li>
            </ul>
          </div>

          <div class="tip-card">
            <div class="tip-card-head"><h3>🌐 Chương 6: CNH - HĐH & Hội nhập</h3><span class="q-pill q-pill-chapter">50 câu</span></div>
            <div class="tip-chant">✨ "1 Hơi – 2 Điện – 3 Tin – 4 AI/IoT" • "95 ASEAN – 07 WTO"</div>
            <ul class="tip-bullets">
              <li><strong>Mô hình CNH:</strong> Cổ điển (Anh: công nghiệp nhẹ) • Liên Xô (công nghiệp nặng) • Nhật/NICs (rút ngắn, xuất khẩu).</li>
              <li><strong>Kinh tế tri thức (OECD 1995):</strong> Tri thức là lực lượng sản xuất trực tiếp hàng đầu.</li>
              <li><strong>Rủi ro hội nhập của nước đang phát triển:</strong> Nguy cơ thành "bãi thải công nghiệp".</li>
              <li><strong>Độc lập, tự chủ + Hội nhập:</strong> Kết hợp sức mạnh dân tộc với <strong>sức mạnh thời đại</strong>.</li>
            </ul>
          </div>
        </div>
      `;
    } else if (activeTipTab === 'compare') {
      const pairs = [
        {
          title: '1. Quy luật kinh tế vs Chính sách kinh tế (Chương 1)',
          aTitle: 'Quy luật kinh tế',
          aBody: 'Tồn tại <strong>KHÁCH QUAN</strong>, không phụ thuộc ý chí con người. Con người không thể xóa bỏ, chỉ có thể nhận thức và vận dụng.',
          bTitle: 'Chính sách kinh tế',
          bBody: 'Sản phẩm <strong>CHỦ QUAN</strong> của con người/Nhà nước, được xây dựng dựa trên sự nhận thức quy luật kinh tế.',
        },
        {
          title: '2. Năng suất lao động vs Cường độ lao động (Chương 2)',
          aTitle: 'Năng suất lao động tăng ↑',
          aBody: 'Số lượng SP tăng • <strong>Giá trị 1 đơn vị SP GIẢM ↓</strong> • Tổng giá trị trong 1 đơn vị thời gian KHÔNG đổi.',
          bTitle: 'Cường độ lao động tăng ↑',
          bBody: 'Số lượng SP tăng • <strong>Giá trị 1 đơn vị SP KHÔNG ĐỔI</strong> • Tổng giá trị TĂNG ↑ (vì hao phí sức lực nhiều hơn).',
        },
        {
          title: '3. Tư bản Bất biến / Khả biến vs Cố định / Lưu động (Chương 3 — Hay nhầm nhất!)',
          aTitle: 'Bất biến (c) / Khả biến (v)',
          aBody: 'Căn cứ: <strong>Vai trò trong quá trình tạo ra giá trị thặng dư (m)</strong>. Chỉ <strong>v</strong> (sức lao động) tạo ra m.',
          bTitle: 'Cố định (c1) / Lưu động (c2 + v)',
          bBody: 'Căn cứ: <strong>Phương thức chuyển giá trị vào sản phẩm</strong>. Cố định chuyển dần (khấu hao); Lưu động chuyển hết 1 lần.',
        },
        {
          title: '4. Tích tụ tư bản vs Tập trung tư bản (Chương 3)',
          aTitle: 'Tích TỤ tư bản ("Tự lớn")',
          aBody: 'Tăng quy mô tư bản cá biệt bằng <strong>tư bản hóa giá trị thặng dư (m)</strong> → Làm <strong>TĂNG</strong> tổng tư bản xã hội.',
          bTitle: 'Tập TRUNG tư bản ("Chung lại")',
          aBody: 'Hợp nhất/sáp nhập nhiều tư bản cá biệt <strong>có sẵn</strong> → <strong>KHÔNG làm tăng</strong> tổng tư bản xã hội.',
        },
        {
          title: '5. m Tuyệt đối vs m Tương đối vs m Siêu ngạch (Chương 3)',
          aTitle: 'm Tuyệt đối',
          aBody: '<strong>Kéo dài ngày lao động</strong> hoặc tăng cường độ lao động (trong khi TGLĐ tất yếu không đổi).',
          bTitle: 'm Tương đối & Siêu ngạch',
          bBody: '<strong>Tương đối:</strong> Rút ngắn t nhờ tăng NSLĐ <strong>xã hội</strong>. <strong>Siêu ngạch:</strong> Nhờ tăng NSLĐ <strong>cá biệt</strong> (từng DN).',
        },
        {
          title: '6. Xuất khẩu Hàng hóa vs Xuất khẩu Tư bản (Chương 4)',
          aTitle: 'Xuất khẩu Hàng hóa',
          aBody: 'Đặc trưng của giai đoạn <strong>CNTB Tự do cạnh tranh</strong> — đưa hàng hóa ra nước ngoài bán để thu lợi nhuận.',
          bTitle: 'Xuất khẩu Tư bản',
          bBody: 'Đặc trưng của <strong>CNTB Độc quyền</strong> — mang vốn/đầu tư ra nước ngoài sản xuất để chiếm giá trị thặng dư tại chỗ.',
        },
      ];
      container.innerHTML = `
        <div class="compare-grid">
          ${pairs.map((p) => `
            <div class="compare-card">
              <h4>⚡ ${p.title}</h4>
              <div class="compare-cols">
                <div class="compare-col"><strong class="col-a">${p.aTitle}</strong>${p.aBody}</div>
                <div class="compare-col"><strong class="col-b">${p.bTitle}</strong>${p.bBody}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (activeTipTab === 'dates') {
      const milestones = [
        { y: '1615', t: 'A. Montchrétien', d: 'Tác phẩm "Chuyên luận về kinh tế chính trị" — xuất hiện thuật ngữ KTCT lần đầu.' },
        { y: '1784', t: 'James Watt (Anh)', d: 'Cải tiến máy hơi nước — mở đầu cơ giới hóa (Cách mạng CN lần 1).' },
        { y: '1873', t: 'Khủng hoảng kinh tế 1873', d: 'Thôn tính DN nhỏ, thúc đẩy cực mạnh quá trình tập trung tư bản & độc quyền.' },
        { y: '1995', t: 'ASEAN & OECD', d: 'Việt Nam gia nhập ASEAN (1995) • OECD đưa ra định nghĩa "Kinh tế tri thức" (1995).' },
        { y: '1998', t: 'Gia nhập APEC', d: 'Việt Nam trở thành thành viên Diễn đàn Hợp tác Kinh tế châu Á - Thái Bình Dương.' },
        { y: '2007', t: 'Gia nhập WTO', d: 'Việt Nam chính thức trở thành thành viên Tổ chức Thương mại Thế giới (WTO).' },
        { y: '2011', t: 'Hội chợ Hannover (Đức)', d: 'Thuật ngữ "Cách mạng công nghiệp lần thứ tư (4.0)" được đề cập lần đầu.' },
      ];
      const people = [
        { y: 'Trọng nông', t: 'F. Quesney, J. Turgot', d: 'Đại diện tiêu biểu ở Pháp; coi chỉ nông nghiệp mới tạo ra sản phẩm thuần túy.' },
        { y: 'Cổ điển Anh', t: 'W. Petty', d: 'Chuyển đối tượng nghiên cứu từ lưu thông sang sản xuất.' },
        { y: 'Cổ điển Anh', t: 'A. Smith', d: 'Xác lập KTCT trở thành một môn khoa học độc lập có hệ thống.' },
        { y: 'Cổ điển Anh', t: 'D. Ricardo', d: 'Đại diện cho giai đoạn đại công nghiệp cơ khí.' },
        { y: 'Mác - Lênin', t: 'C. Mác & Ph. Ăngghen', d: 'Kế thừa trực tiếp KTCT cổ điển Anh; xây dựng học thuyết Giá trị thặng dư.' },
        { y: 'Mác - Lênin', t: 'V.I. Lênin', d: 'Bổ sung & phát triển lý luận về chủ nghĩa tư bản độc quyền & độc quyền nhà nước.' },
      ];
      container.innerHTML = `
        <h3 style="margin:0 0 12px;font-size:16px">📅 7 Mốc năm chắc chắn gặp trong đề</h3>
        <div class="timeline-grid">
          ${milestones.map((m) => `
            <div class="time-card">
              <span class="time-year">${m.y}</span>
              <strong>${m.t}</strong>
              <small>${m.d}</small>
            </div>
          `).join('')}
        </div>
        <h3 style="margin:8px 0 12px;font-size:16px">👤 6 Nhà kinh tế học hay hỏi nhất</h3>
        <div class="timeline-grid">
          ${people.map((p) => `
            <div class="time-card">
              <span class="time-year">${p.y}</span>
              <strong>${p.t}</strong>
              <small>${p.d}</small>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="tips-grid">
          <div class="tip-card">
            <h3>⚠️ 1. Mẹo né bẫy câu "KHÔNG / SAI" (19 câu)</h3>
            <p style="margin:0;font-size:13.5px;color:var(--text-muted)">Khoanh tròn chữ <strong>KHÔNG / SAI</strong> ngay khi đọc đề! Trong bộ đề này, đáp án SAI thường có 2 dấu hiệu rất rõ:</p>
            <ul class="tip-bullets">
              <li><strong>Quá cực đoan:</strong> chứa từ <em>"tuyệt đối hóa", "hoàn toàn", "tách biệt", "thôn tính", "triệt tiêu hoàn toàn"</em>.</li>
              <li><strong>Lệch nhóm:</strong> 3 đáp án kia cùng nói về lợi ích chung/quy luật khách quan, chỉ 1 đáp án đi ngược lại (VD: <em>"Chức năng xã hội"</em>).</li>
            </ul>
          </div>

          <div class="tip-card">
            <h3>🎲 2. Không học vẹt vị trí A/B/C/D!</h3>
            <p style="margin:0;font-size:13.5px;color:var(--text-muted)">Trong 2 file PDF gốc có tới <strong>139/300 câu (~46%)</strong> nằm ở đáp án B, nhưng khi thi thật máy tính sẽ <strong>trộn ngẫu nhiên đáp án</strong>.</p>
            <ul class="tip-bullets">
              <li>Luôn bật chế độ <strong>🔀 Trộn đáp án</strong> trong game để luyện mắt bắt <strong>từ khóa chính</strong> thay vì nhớ chữ cái.</li>
            </ul>
          </div>

          <div class="tip-card">
            <h3>🔍 3. Kỹ thuật bắt "Từ khóa mỏ neo" (1 giây/câu)</h3>
            <p style="margin:0;font-size:13.5px;color:var(--text-muted)">Đừng cố học thuộc lòng cả câu dài 30 chữ — chỉ cần nhớ <strong>cặp từ khóa hỏi → đáp</strong>:</p>
            <ul class="tip-bullets">
              <li><em>"đặc thù nhất"</em> → <strong>trừu tượng hóa khoa học</strong></li>
              <li><em>"hòn đá tảng"</em> → <strong>giá trị thặng dư</strong></li>
              <li><em>"vai trò chủ đạo"</em> → <strong>kinh tế nhà nước</strong></li>
              <li><em>"động lực quan trọng"</em> → <strong>kinh tế tư nhân</strong></li>
            </ul>
          </div>

          <div class="tip-card">
            <h3>⏱️ 4. Quy tắc 3 bước ôn trong 2 ngày trước thi</h3>
            <ul class="tip-bullets">
              <li><strong>Bước 1 (15 phút):</strong> Lướt qua mục <strong>🗺️ Sơ đồ 6 Chương</strong> & <strong>💡 Thần chú</strong> để nắm khung xương.</li>
              <li><strong>Bước 2 (Theo chương):</strong> Chơi <strong>⚡ Chinh Phục</strong> từng chương (50 câu), sau đó bấm ngay <strong>"🎯 Ôn câu từng làm sai"</strong> cho đến khi về 0 câu sai.</li>
              <li><strong>Bước 3 (Thi thật):</strong> Làm 2–3 đề <strong>📝 Thi Thử 50 câu / 40 phút</strong> — đạt đều ≥ 8.5 là cực kỳ yên tâm vào phòng thi!</li>
            </ul>
          </div>
        </div>
      `;
    }
  }

  // ==================== VISUAL MINDMAP GALLERY ====================
  let activeMindmapChapter = 1;

  function openMindmaps(chId = 1) {
    activeMindmapChapter = chId;
    renderMindmapView();
    showView('mindmap');
  }

  function renderMindmapView() {
    $('#mm-tabs').innerHTML = CHAPTERS.map((c) => `
      <button class="mm-tab ${c.id === activeMindmapChapter ? 'active' : ''}" data-mmtab="${c.id}">
        ${c.icon} ${c.short}
      </button>
    `).join('');
    $$('[data-mmtab]').forEach((b) => {
      b.onclick = () => {
        activeMindmapChapter = Number(b.dataset.mmtab);
        renderMindmapView();
      };
    });

    const ch = getChapterObj(activeMindmapChapter);
    const vis = VISUALS.chapters[ch.id] || {};
    const diagList = (vis.diagrams || []).map((id) => VISUALS.diagrams[id]).filter(Boolean);

    $('#mm-stage').innerHTML = `
      <div class="mm-hero">
        <img src="${vis.image || ''}" alt="${ch.short}" class="mm-hero-img" />
        <div class="mm-hero-meta">
          <span class="badge-pill">${ch.icon} ${ch.short} • 50 câu hỏi</span>
          <h3>${ch.name}</h3>
          <div class="ch-chips">
            ${(vis.chips || []).map((t) => `<span class="ch-chip">${t}</span>`).join('')}
          </div>
          <div class="mm-hero-actions">
            <button class="primary-btn sm-btn" id="mm-btn-play">⚡ Luyện ${ch.short} ngay</button>
            <button class="secondary-btn sm-btn" id="mm-btn-fc">🃏 Lật thẻ ${ch.short}</button>
          </div>
        </div>
      </div>

      <div class="mm-diagrams-grid">
        ${diagList.map((d) => `
          <div class="mm-diagram-card">
            <h4>${d.title}</h4>
            ${d.svg}
          </div>
        `).join('')}
      </div>
    `;

    $('#mm-btn-play').onclick = () => openPracticeSetup(ch.id);
    $('#mm-btn-fc').onclick = () => openFlashcards(String(ch.id), 'all');
  }

  // ==================== QUESTION BANK & SEARCH ====================
  function getFilteredBankQuestions() {
    const query = normalizeVN($('#bank-search').value.trim());
    const ch = $('#bank-chapter').value;
    const src = $('#bank-source').value;
    const stFilter = $('#bank-status').value;

    return QUESTIONS.filter((q) => {
      if (ch !== 'all' && q.chapter !== Number(ch)) return false;
      if (src !== 'all' && q.source !== src) return false;
      const st = getQStatus(q.id);
      if (stFilter === 'wrong' && st !== 'wrong') return false;
      if (stFilter === 'bookmarked' && !state.bookmarks[q.id]) return false;
      if (stFilter === 'unmastered' && st === 'mastered') return false;
      if (stFilter === 'mastered' && st !== 'mastered') return false;
      if (query) {
        const hay = normalizeVN(q.question + ' ' + q.options.join(' '));
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function renderBank() {
    if ($('#bank-chapter').options.length <= 1) {
      populateChapterSelect($('#bank-chapter'), 'Tất cả 6 chương');
    }
    const list = getFilteredBankQuestions();
    const hideAns = $('#bank-hide-ans').checked;
    $('#bank-count').textContent = `Đang hiển thị ${list.length} / ${QUESTIONS.length} câu`;
    $('#btn-clear-search').classList.toggle('hidden', !$('#bank-search').value);

    if (list.length === 0) {
      $('#bank-list').innerHTML = `<p style="text-align:center;color:var(--text-muted);padding:32px">Không tìm thấy câu hỏi nào khớp điều kiện.</p>`;
      return;
    }

    const stMap = { new: '🆕 Mới', learning: '📘 Đang ôn', mastered: '✅ Đã thuộc', wrong: '⚠️ Hay sai' };
    $('#bank-list').innerHTML = list.map((q) => {
      const ch = getChapterObj(q.chapter);
      const isBm = !!state.bookmarks[q.id];
      const st = getQStatus(q.id);
      return `
        <div class="bank-item ${hideAns ? 'hide-answers' : ''}" data-bank-id="${q.id}">
          <div class="q-meta-row" style="margin-bottom:4px">
            <span class="q-pill q-pill-chapter">${ch.icon} ${ch.short}</span>
            <span class="q-pill q-pill-source">${q.source === 'main' ? 'Đề chính' : 'Bổ sung'} #${q.number}</span>
            <span class="q-pill q-pill-status">${stMap[st]}</span>
            <button class="icon-btn bookmark-btn ${isBm ? 'active' : ''}" style="margin-left:auto;width:32px;height:32px;font-size:14px" data-bm="${q.id}" title="Đánh dấu">${isBm ? '★' : '☆'}</button>
          </div>
          <div class="bank-q">${formatQuestionText(q.question)}</div>
          <ul class="bank-opts">
            ${q.options.map((o, i) => `
              <li class="${i === q.answer ? 'is-ans' : ''}">
                <strong>${LETTERS[i]}.</strong> ${escapeHtml(o)}
              </li>
            `).join('')}
          </ul>
          ${hideAns ? `<button class="bank-reveal-btn" data-reveal="${q.id}">👁️ Hiện đáp án câu này</button>` : ''}
        </div>
      `;
    }).join('');

    $$('[data-bm]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.bm;
        if (state.bookmarks[id]) delete state.bookmarks[id];
        else state.bookmarks[id] = true;
        saveState();
        btn.classList.toggle('active', !!state.bookmarks[id]);
        btn.textContent = state.bookmarks[id] ? '★' : '☆';
      };
    });
    $$('[data-reveal]').forEach((btn) => {
      btn.onclick = () => {
        const card = btn.closest('.bank-item');
        card.classList.toggle('hide-answers');
        btn.textContent = card.classList.contains('hide-answers') ? '👁️ Hiện đáp án câu này' : '🙈 Ẩn đáp án';
      };
    });
  }

  // ==================== SETTINGS & DATA EXPORT/IMPORT ====================
  function openSettings() {
    $('#set-shuffle-opts').checked = state.settings.shuffleOpts;
    $('#set-shuffle-qs').checked = state.settings.shuffleQs;
    $('#set-requeue-wrong').checked = state.settings.requeueWrong;
    $('#set-auto-next').checked = state.settings.autoNext;
    $('#set-sound').checked = state.settings.sound;
    $('#settings-modal').classList.remove('hidden');
  }

  function closeSettings() {
    $('#settings-modal').classList.add('hidden');
  }

  // ==================== EVENT WIRING ====================
  function bindEvents() {
    $('#btn-home').onclick = () => showView('home');
    $$('[data-go="home"]').forEach((b) => (b.onclick = () => showView('home')));
    $('#rank-pill').onclick = openProfileModal;
    $('#btn-hero-profile').onclick = openProfileModal;
    $('#btn-lb-edit-profile').onclick = openProfileModal;
    $('#btn-close-profile').onclick = closeProfileModal;
    $('#profile-modal').onclick = (e) => { if (e.target === $('#profile-modal')) closeProfileModal(); };
    $('#btn-random-nick').onclick = () => {
      if (LB) $('#prof-nickname-input').value = LB.generateRandomName();
    };
    $('#btn-save-profile').onclick = () => {
      const name = $('#prof-nickname-input').value.trim();
      if (!name) { showToast('Vui lòng nhập biệt danh!'); return; }
      state.profile.nickname = name.slice(0, 28);
      state.profile.avatar = selectedProfileAvatar;
      saveState();
      closeProfileModal();
      if (currentView === 'leaderboard') renderLeaderboard();
      showToast(`✅ Đã cập nhật hồ sơ: ${state.profile.avatar} ${state.profile.nickname}`);
    };
    $('#btn-new-anon-account').onclick = () => {
      if (!confirm('Tạo một tài khoản ẩn danh mới hoàn toàn (0 XP, chưa có bài làm) để người khác cùng chơi trên máy này? Tài khoản hiện tại vẫn được giữ nguyên.')) return;
      stopAllTimers();
      const keepTheme = state.settings.theme;
      state = defaultState();
      state.settings.theme = keepTheme;
      saveState();
      applyTheme();
      showView('home');
      openProfileModal();
      showToast(`🎭 Đã tạo tài khoản ẩn danh mới: ${state.profile.avatar} ${state.profile.nickname}`);
    };
    $('#btn-prof-open-history').onclick = () => {
      closeProfileModal();
      openHistory('all');
    };

    $('#btn-leaderboard-nav').onclick = () => openLeaderboard('xp');
    $('#btn-open-leaderboard').onclick = () => openLeaderboard('xp');
    $('#btn-history-nav').onclick = () => openHistory('all');
    $('#btn-open-history').onclick = () => openHistory('all');
    $('#btn-hist-switch-acc').onclick = openProfileModal;
    $('#lb-show-bots').onchange = () => renderLeaderboard();
    $('#btn-tips-nav').onclick = () => openTips('mnemonics');
    $('#btn-open-tips').onclick = () => openTips('mnemonics');
    $('#btn-mindmap-nav').onclick = () => openMindmaps(1);
    $('#btn-open-mindmap').onclick = () => openMindmaps(1);
    $('#btn-open-bank-hero').onclick = () => showView('bank');
    $('#btn-bank-nav').onclick = () => showView('bank');

    // Targeted drills inside Tips view
    $('#btn-drill-traps').onclick = () => {
      const list = QUESTIONS.filter((q) => /KHÔNG|SAI|ngoại trừ/i.test(q.question));
      startPlaySession({ mode: 'practice', label: '⚠️ Luyện câu bẫy KHÔNG / SAI', questions: shuffle(list) });
    };
    $('#btn-drill-fill').onclick = () => {
      const list = QUESTIONS.filter((q) => /điền từ/i.test(q.question));
      startPlaySession({ mode: 'practice', label: '✍️ Luyện câu Điền từ thích hợp', questions: shuffle(list) });
    };
    $('#btn-drill-people').onclick = () => {
      const list = QUESTIONS.filter((q) => /\b(1[6-9]\d\d|20\d\d)\b|(Montchrétien|Petty|Smith|Ricardo|Quesney|Turgot|Watt|Lênin|Ăngghen)/i.test(q.question + ' ' + q.options[q.answer]));
      startPlaySession({ mode: 'practice', label: '👤 Luyện Tác giả & Mốc năm', questions: shuffle(list) });
    };

    $('#btn-theme').onclick = () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      saveState();
    };
    $('#btn-sound').onclick = () => {
      state.settings.sound = !state.settings.sound;
      applyTheme();
      saveState();
      showToast(state.settings.sound ? '🔊 Đã bật âm thanh' : '🔇 Đã tắt âm thanh');
    };

    // Home modes
    $('#mode-practice').onclick = () => openPracticeSetup('all');
    $('#mode-survival').onclick = () => startSurvivalMode();
    $('#mode-exam').onclick = () => openExamSetup();
    $('#mode-flashcard').onclick = () => openFlashcards('all', 'all');

    $$('[data-quick-source]').forEach((b) => {
      b.onclick = () => openPracticeSetup(b.dataset.quickSource);
    });

    // Play Arena controls
    $('#btn-quit-play').onclick = () => {
      if (playState.index > 0 && playState.index < playState.queue.length) {
        if (!confirm('Thoát phiên chơi hiện tại? Tiến độ từng câu đã làm vẫn được tự động lưu.')) return;
      }
      showView('home');
    };
    $('#btn-next-q').onclick = () => nextPlayQuestion();
    $('#btn-toggle-diagram').onclick = () => {
      const box = $('#play-diagram-box');
      const isHidden = box.classList.toggle('hidden');
      $('#btn-toggle-diagram').textContent = isHidden ? '🗺️ Sơ đồ nhớ nhanh' : '🙈 Ẩn sơ đồ';
    };
    $('#btn-5050').onclick = () => use5050();
    $('#btn-bookmark').onclick = () => {
      const q = playState.queue[playState.index]?.q;
      if (!q) return;
      if (state.bookmarks[q.id]) delete state.bookmarks[q.id];
      else state.bookmarks[q.id] = true;
      saveState();
      const isBm = !!state.bookmarks[q.id];
      $('#btn-bookmark').textContent = isBm ? '★' : '☆';
      $('#btn-bookmark').classList.toggle('active', isBm);
      showToast(isBm ? '⭐ Đã lưu vào câu đánh dấu' : 'Đã bỏ đánh dấu');
    };

    // Exam controls
    $('#btn-quit-exam').onclick = () => {
      if (confirm('Bạn chắc chắn muốn hủy bài thi thử hiện tại?')) showView('home');
    };
    $('#btn-submit-exam').onclick = () => {
      const unanswered = examState.questions.length - Object.keys(examState.answers).length;
      const msg = unanswered > 0
        ? `Bạn còn ${unanswered} câu chưa trả lời. Vẫn muốn nộp bài chứ?`
        : 'Xác nhận nộp bài thi thử và chấm điểm ngay?';
      if (confirm(msg)) submitExam();
    };
    $('#btn-exam-flag').onclick = () => {
      examState.flags[examState.index] = !examState.flags[examState.index];
      renderExamUI();
    };
    $('#btn-exam-prev').onclick = () => {
      if (examState.index > 0) { examState.index--; renderExamUI(); }
    };
    $('#btn-exam-next').onclick = () => {
      if (examState.index < examState.questions.length - 1) {
        examState.index++;
        renderExamUI();
      } else {
        $('#btn-submit-exam').click();
      }
    };

    // Flashcard controls
    $('#fc-card').onclick = () => flipFlashcard();
    $('#btn-fc-flip').onclick = () => flipFlashcard();
    $('#btn-fc-again').onclick = () => rateFlashcard(false);
    $('#btn-fc-good').onclick = () => rateFlashcard(true);
    $('#fc-filter-chapter').onchange = () => buildFlashcardDeck();
    $('#fc-filter-status').onchange = () => buildFlashcardDeck();
    $('#fc-show-opts').onchange = () => renderFlashcard();
    $('#btn-fc-shuffle').onclick = () => { buildFlashcardDeck(true); showToast('🔀 Đã trộn lại bộ thẻ!'); };
    $('#btn-fc-bookmark').onclick = () => {
      const q = fcState.deck[fcState.index];
      if (!q) return;
      if (state.bookmarks[q.id]) delete state.bookmarks[q.id];
      else state.bookmarks[q.id] = true;
      saveState();
      const isBm = !!state.bookmarks[q.id];
      $('#btn-fc-bookmark').textContent = isBm ? '★' : '☆';
      $('#btn-fc-bookmark').classList.toggle('active', isBm);
    };

    // Bank controls
    $('#bank-search').oninput = () => renderBank();
    $('#btn-clear-search').onclick = () => { $('#bank-search').value = ''; renderBank(); };
    $('#bank-chapter').onchange = () => renderBank();
    $('#bank-source').onchange = () => renderBank();
    $('#bank-status').onchange = () => renderBank();
    $('#bank-hide-ans').onchange = () => renderBank();
    $('#btn-practice-filtered').onclick = () => {
      const list = getFilteredBankQuestions();
      if (list.length === 0) { showToast('Không có câu hỏi nào trong bộ lọc!'); return; }
      startPlaySession({
        mode: 'practice',
        label: `📚 Bộ lọc sổ tay (${list.length} câu)`,
        questions: state.settings.shuffleQs ? shuffle(list) : list,
      });
    };

    // Settings Modal
    $('#btn-settings').onclick = openSettings;
    $('#btn-close-settings').onclick = closeSettings;
    $('#settings-modal').onclick = (e) => { if (e.target === $('#settings-modal')) closeSettings(); };

    $('#set-shuffle-opts').onchange = (e) => { state.settings.shuffleOpts = e.target.checked; saveState(); };
    $('#set-shuffle-qs').onchange = (e) => { state.settings.shuffleQs = e.target.checked; saveState(); };
    $('#set-requeue-wrong').onchange = (e) => { state.settings.requeueWrong = e.target.checked; saveState(); };
    $('#set-auto-next').onchange = (e) => { state.settings.autoNext = e.target.checked; saveState(); };
    $('#set-sound').onchange = (e) => { state.settings.sound = e.target.checked; applyTheme(); saveState(); };

    $('#btn-export-data').onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ktct-tien-do-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('💾 Đã xuất file sao lưu tiến độ!');
    };

    $('#input-import-data').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || typeof parsed !== 'object') throw new Error('Invalid');
          const importedProfile = parsed.profile && parsed.profile.uid ? parsed.profile : state.profile;
          state = {
            ...defaultState(importedProfile),
            ...parsed,
            profile: importedProfile,
            sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
            settings: { ...defaultState().settings, ...(parsed.settings || {}) },
          };
          saveState();
          applyTheme();
          renderHome();
          closeSettings();
          showToast('✅ Đã khôi phục tiến độ thành công!');
        } catch {
          showToast('❌ File không hợp lệ!');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    $('#btn-reset-data').onclick = () => {
      if (!confirm('Xóa toàn bộ XP, kỷ lục và tiến độ học 300 câu của tài khoản ẩn danh hiện tại?')) return;
      const keepTheme = state.settings.theme;
      const keepProfile = state.profile;
      state = defaultState(keepProfile);
      state.settings.theme = keepTheme;
      saveState();
      renderHome();
      closeSettings();
      showToast('🗑️ Đã đặt lại tiến độ của tài khoản hiện tại!');
    };

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      if (!$('#profile-modal').classList.contains('hidden')) {
        if (e.key === 'Escape') closeProfileModal();
        return;
      }
      if (!$('#settings-modal').classList.contains('hidden')) {
        if (e.key === 'Escape') closeSettings();
        return;
      }

      const k = e.key.toLowerCase();
      if (currentView === 'play') {
        if (!playState.answered) {
          const map = { '1': 0, '2': 1, '3': 2, '4': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
          if (k in map) {
            const btn = $(`#options-list .option-btn[data-opt-idx="${map[k]}"]`);
            if (btn && !btn.disabled) handlePlayAnswer(map[k]);
          } else if (k === 'h') {
            use5050();
          }
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          nextPlayQuestion();
        }
        if (k === 'b') $('#btn-bookmark').click();
      } else if (currentView === 'exam') {
        const map = { '1': 0, '2': 1, '3': 2, '4': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3 };
        if (k in map) {
          const item = examState.questions[examState.index];
          if (item && item.shuffledOpts[map[k]]) {
            examState.answers[examState.index] = item.shuffledOpts[map[k]].origIdx;
            renderExamUI();
          }
        } else if (e.key === 'ArrowRight') {
          if (examState.index < examState.questions.length - 1) { examState.index++; renderExamUI(); }
        } else if (e.key === 'ArrowLeft') {
          if (examState.index > 0) { examState.index--; renderExamUI(); }
        } else if (k === 'f') {
          $('#btn-exam-flag').click();
        }
      } else if (currentView === 'flashcard') {
        if (e.key === ' ') {
          e.preventDefault();
          flipFlashcard();
        } else if (fcState.flipped) {
          if (k === '1' || e.key === 'ArrowLeft') rateFlashcard(false);
          else if (k === '2' || e.key === 'ArrowRight') rateFlashcard(true);
        }
      }
    });
  }

  // ==================== INIT ====================
  function init() {
    applyTheme();
    updateTopbarHUD();
    bindEvents();
    syncProfileToLeaderboard();
    renderHome();
    if (LB) {
      LB.initCloudIfConfigured().then((info) => {
        if (info && info.mode === 'cloud') {
          syncProfileToLeaderboard();
          if (currentView === 'leaderboard') renderLeaderboard();
        }
      });
    }
  }

  init();
})();
