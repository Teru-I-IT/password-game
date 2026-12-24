/**
 * GameEngine - 『パスワードを忘れただけなのに』 コアゲームエンジン
 *
 * 設計方針:
 * - 1ギミック = 1独立モジュール（registerStage で登録）
 * - 将来の「20〜30ギミックからランダム10問（5問目・10問目固定）」へ即拡張できるシーケンスビルダー
 * - ステルス残機（ライフ非表示・道中累計3ミスでセキュリティロック→ステージ1へ即リトライ）
 * - 2周目以降はステージ0スキップ＆爆速リトライ
 * - IME（全角入力）自動検知＆即時警告
 */
window.PasswordGame = window.PasswordGame || {};

window.PasswordGame.Engine = (() => {
  const MAX_STEALTH_MISSES = 3;

  const registry = new Map();
  let runSequence = []; // 現在の周回で遊ぶ10ステージID配列
  let currentStageIndex = -1; // -1 = intro, 0..9 = stage1..10, 10 = ending
  let currentCleanup = null;
  let stageActive = false;
  let timerRaf = null;
  let timerEndAt = 0;
  let timerTotalMs = 0;
  let imeHideTimer = null;
  let failToastTimer = null;
  let lockTimeout = null;
  let lockKeyHandler = null;

  const state = {
    hasSeenIntro: false,
    runMisses: 0,      // 1周内の道中ミス（ステルス残機）
    totalMisses: 0,    // 累計ミス
    lockCount: 0,      // セキュリティロック回数
    loopCount: 0,      // 10問目記憶喪失ループ回数
    newPassword: '',   // ステージ5で設定した新パスワード
    startedAt: 0,      // 本編開始時刻
    clearedAt: 0,      // クリア時刻
  };

  // DOM 参照
  let elRoot, elHud, elHudBadge, elHudTitle, elTimerWrap, elTimerBar, elTimerText;
  let elMuteBtn, elImeWarning, elFailToast, elFailText, elTitleSplash, elLockOverlay;
  let elLockProgress, elStageFlash, elMobileBlocker;

  function cacheDom() {
    elRoot = document.getElementById('game-root');
    elHud = document.getElementById('top-hud');
    elHudBadge = document.getElementById('hud-stage-badge');
    elHudTitle = document.getElementById('hud-stage-title');
    elTimerWrap = document.getElementById('hud-timer-wrap');
    elTimerBar = document.getElementById('hud-timer-bar');
    elTimerText = document.getElementById('hud-timer-text');
    elMuteBtn = document.getElementById('btn-mute');
    elImeWarning = document.getElementById('ime-warning');
    elFailToast = document.getElementById('auth-fail-toast');
    elFailText = document.getElementById('auth-fail-text');
    elTitleSplash = document.getElementById('title-splash');
    elLockOverlay = document.getElementById('lock-overlay');
    elLockProgress = document.getElementById('lock-progress-fill');
    elStageFlash = document.getElementById('stage-flash');
    elMobileBlocker = document.getElementById('mobile-blocker');
  }

  function checkPlatform() {
    const isSmall = window.innerWidth < 820;
    const isTouchOnly = window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    if (isSmall || isTouchOnly) {
      elMobileBlocker.classList.remove('hidden');
    } else {
      elMobileBlocker.classList.add('hidden');
    }
  }

  function registerStage(def) {
    registry.set(def.id, def);
  }

  /**
   * 試作版は確定10ステージ順を構築。
   * 将来的にステージ数が増えた場合、early/mid/late プールからランダム抽出しつつ
   * index 4 (5問目: newpass) と index 9 (10問目: final) を固定する拡張に対応。
   */
  function buildRunSequence() {
    const allMain = Array.from(registry.values())
      .filter((s) => s.slot !== 'intro' && s.slot !== 'ending')
      .sort((a, b) => (a.order || 99) - (b.order || 99));

    const fixed5 = allMain.find((s) => s.slot === 'newpass');
    const fixed10 = allMain.find((s) => s.slot === 'final');
    const others = allMain.filter((s) => s !== fixed5 && s !== fixed10);

    const first4 = others.slice(0, 4);
    const next4 = others.slice(4, 8);
    return [...first4, fixed5, ...next4, fixed10].filter(Boolean).map((s) => s.id);
  }

  function setTheme(themeClass) {
    document.body.className = themeClass || 'theme-modern';
  }

  function flashTransition() {
    elStageFlash.classList.add('hidden');
    void elStageFlash.offsetWidth;
    elStageFlash.classList.remove('hidden');
    setTimeout(() => elStageFlash.classList.add('hidden'), 250);
  }

  function showImeWarning() {
    elImeWarning.classList.remove('hidden');
    clearTimeout(imeHideTimer);
    imeHideTimer = setTimeout(() => {
      elImeWarning.classList.add('hidden');
    }, 2400);
  }

  function hideImeWarning() {
    clearTimeout(imeHideTimer);
    elImeWarning.classList.add('hidden');
  }

  function showFailToast(msg = '認証に失敗しました') {
    elFailText.textContent = msg;
    elFailToast.classList.remove('hidden');
    elFailToast.classList.remove('shake');
    void elFailToast.offsetWidth;
    elFailToast.classList.add('shake');
    clearTimeout(failToastTimer);
    failToastTimer = setTimeout(() => {
      elFailToast.classList.add('hidden');
    }, 1500);
  }

  function stopTimer() {
    if (timerRaf) {
      cancelAnimationFrame(timerRaf);
      timerRaf = null;
    }
    elTimerWrap.classList.add('hidden');
  }

  function startTimer(seconds, onTimeout) {
    stopTimer();
    if (!seconds || seconds <= 0) return;
    timerTotalMs = seconds * 1000;
    timerEndAt = performance.now() + timerTotalMs;
    elTimerWrap.classList.remove('hidden');
    elTimerBar.classList.remove('urgent');

    const tick = (now) => {
      if (!stageActive) return;
      const remain = Math.max(0, timerEndAt - now);
      const pct = (remain / timerTotalMs) * 100;
      elTimerBar.style.width = `${pct}%`;
      elTimerText.textContent = `${(remain / 1000).toFixed(1)}s`;
      if (remain <= 4000) {
        elTimerBar.classList.add('urgent');
      }
      if (remain <= 0) {
        timerRaf = null;
        if (typeof onTimeout === 'function') {
          onTimeout();
        }
        return;
      }
      timerRaf = requestAnimationFrame(tick);
    };
    timerRaf = requestAnimationFrame(tick);
  }

  function cleanupCurrentStage() {
    stageActive = false;
    stopTimer();
    hideImeWarning();
    if (typeof currentCleanup === 'function') {
      try {
        currentCleanup();
      } catch (e) {
        console.error('Stage cleanup error:', e);
      }
      currentCleanup = null;
    }
    elRoot.innerHTML = '';
  }

  function attachImeDetector(stageDef) {
    if (!stageDef.imeCheck) return () => {};
    const fullWidthRegex = /[^\x00-\x7F]/;

    const onCompStart = () => showImeWarning();
    const onKeyDown = (e) => {
      if (e.isComposing || e.key === 'Process' || e.keyCode === 229) {
        showImeWarning();
      }
    };
    const onInput = (e) => {
      const target = e.target;
      if (target && typeof target.value === 'string' && fullWidthRegex.test(target.value)) {
        showImeWarning();
      }
    };

    window.addEventListener('compositionstart', onCompStart, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('input', onInput, true);

    return () => {
      window.removeEventListener('compositionstart', onCompStart, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('input', onInput, true);
    };
  }

  function loadStageById(stageId, options = {}) {
    cleanupCurrentStage();
    const def = registry.get(stageId);
    if (!def) {
      console.error('Stage not found:', stageId);
      return;
    }

    setTheme(def.theme || 'theme-modern');

    // HUD 表示制御（導入・10問目の静寂・エンディングでは隠す）
    const isMainStep = currentStageIndex >= 0 && currentStageIndex < runSequence.length;
    if (isMainStep && !def.hideHud) {
      elHud.classList.remove('hidden');
      elHudBadge.textContent = `STEP ${currentStageIndex + 1} / ${runSequence.length}`;
      elHudTitle.textContent = def.title || '';
    } else {
      elHud.classList.add('hidden');
    }

    stageActive = true;
    const detachIme = attachImeDetector(def);

    const api = {
      state,
      sound: window.PasswordGame.Sound,
      showImeWarning,
      hideImeWarning,
      startTimer: (sec, onTimeout) => startTimer(sec, onTimeout),
      stopTimer,
      complete: () => {
        if (!stageActive) return;
        stageActive = false;
        stopTimer();
        window.PasswordGame.Sound.success();
        handleStageComplete(def);
      },
      /**
       * 道中ステージのミス処理（ステルス残機）
       * @param {string} message - 表示メッセージ
       * @param {{ keepGoing?: boolean }} opts
       */
      fail: (message = '認証に失敗しました', opts = {}) => {
        if (!stageActive) return;
        state.totalMisses += 1;

        // ステージ1〜9（道中）はステルス残機を消費
        if (def.slot !== 'intro' && def.slot !== 'final' && def.slot !== 'ending') {
          state.runMisses += 1;
          if (state.runMisses >= MAX_STEALTH_MISSES) {
            triggerSecurityLock();
            return;
          }
        }

        window.PasswordGame.Sound.error();
        showFailToast(message);

        if (opts.keepGoing) {
          return;
        }

        // 即リトライ（爆速テンポ）
        stageActive = false;
        stopTimer();
        setTimeout(() => {
          loadStageById(stageId, { isRetry: true });
        }, 520);
      },
      /**
       * 10問目（最終ログイン）で「また忘れた方はこちら」が押された時の無限ループ
       */
      loopBackToStage1: () => {
        if (!stageActive) return;
        state.loopCount += 1;
        state.runMisses = 0;
        window.PasswordGame.Sound.error();
        showFailToast('パスワード再設定を最初からやり直します');
        stageActive = false;
        stopTimer();
        setTimeout(() => {
          startRunFromStage1();
        }, 500);
      },
      restartAll: () => {
        state.runMisses = 0;
        state.totalMisses = 0;
        state.lockCount = 0;
        state.loopCount = 0;
        state.newPassword = '';
        state.startedAt = performance.now();
        state.clearedAt = 0;
        startRunFromStage1();
      },
    };

    const stageCleanup = def.mount(elRoot, api, options);
    currentCleanup = () => {
      detachIme();
      if (typeof stageCleanup === 'function') {
        stageCleanup();
      }
    };

    if (def.timeLimit && def.timeLimit > 0 && !def.manualTimer) {
      startTimer(def.timeLimit, () => {
        api.fail('時間切れ：認証に失敗しました');
      });
    }
  }

  function triggerSecurityLock() {
    cleanupCurrentStage();
    state.lockCount += 1;
    state.runMisses = 0;
    window.PasswordGame.Sound.lockout();

    elLockOverlay.classList.remove('hidden');
    elLockProgress.style.transition = 'none';
    elLockProgress.style.width = '0%';
    void elLockProgress.offsetWidth;
    elLockProgress.style.transition = 'width 1.4s linear';
    elLockProgress.style.width = '100%';

    const proceed = () => {
      clearTimeout(lockTimeout);
      if (lockKeyHandler) {
        window.removeEventListener('keydown', lockKeyHandler);
        elLockOverlay.removeEventListener('click', proceed);
        lockKeyHandler = null;
      }
      elLockOverlay.classList.add('hidden');
      startRunFromStage1();
    };

    lockKeyHandler = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        proceed();
      }
    };

    window.addEventListener('keydown', lockKeyHandler);
    elLockOverlay.addEventListener('click', proceed);
    lockTimeout = setTimeout(proceed, 1450);
  }

  function handleStageComplete(def) {
    if (def.slot === 'intro') {
      state.hasSeenIntro = true;
      state.startedAt = performance.now();
      showTitleSplashThenStart();
      return;
    }

    currentStageIndex += 1;
    if (currentStageIndex < runSequence.length) {
      const nextId = runSequence[currentStageIndex];
      const nextDef = registry.get(nextId);
      // 10問目の「静寂」へ入る瞬間はフラッシュ無しでスッと落とす演出
      if (nextDef && nextDef.slot === 'final') {
        setTimeout(() => loadStageById(nextId), 320);
      } else {
        flashTransition();
        setTimeout(() => loadStageById(nextId), 240);
      }
    } else {
      state.clearedAt = performance.now();
      setTimeout(() => loadStageById('ending'), 380);
    }
  }

  function showTitleSplashThenStart() {
    cleanupCurrentStage();
    window.PasswordGame.Sound.titleJingle();
    elTitleSplash.classList.remove('hidden');
    const fill = elTitleSplash.querySelector('.title-loading-fill');
    if (fill) {
      fill.style.animation = 'none';
      void fill.offsetWidth;
      fill.style.animation = 'splashLoad 1.65s ease-in-out forwards';
    }
    setTimeout(() => {
      elTitleSplash.classList.add('hidden');
      startRunFromStage1();
    }, 1750);
  }

  function startRunFromStage1() {
    runSequence = buildRunSequence();
    currentStageIndex = 0;
    state.runMisses = 0;
    flashTransition();
    loadStageById(runSequence[0]);
  }

  function init() {
    cacheDom();
    checkPlatform();
    window.addEventListener('resize', checkPlatform);

    elMuteBtn.addEventListener('click', () => {
      const muted = window.PasswordGame.Sound.toggleMute();
      elMuteBtn.textContent = muted ? '🔇' : '🔊';
    });

    // URLハッシュ ?stage=stage08 などで開発テスト用ジャンプも可能に（通常プレイは影響なし）
    const params = new URLSearchParams(window.location.search);
    const debugStage = params.get('stage');
    if (debugStage && registry.has(debugStage)) {
      runSequence = buildRunSequence();
      state.hasSeenIntro = true;
      state.startedAt = performance.now();
      state.newPassword = params.get('pw') || 'Test1234!';
      const idx = runSequence.indexOf(debugStage);
      currentStageIndex = idx >= 0 ? idx : runSequence.length;
      loadStageById(debugStage);
      return;
    }

    currentStageIndex = -1;
    loadStageById('stage00_intro');
  }

  return {
    registerStage,
    init,
    getState: () => state,
  };
})();
