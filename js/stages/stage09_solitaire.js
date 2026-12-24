/**
 * ステージ9: エラーウィンドウの階段（終盤・レトロ崩壊）
 * ドラッグすると残像が無限に伸びるレトロエラー窓（ソリティア現象）が画面を埋め尽くす。
 * 窓をかき分けて奥の「続行」ボタンを掘り出して押せばクリア！
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage09_solitaire',
  slot: 'late',
  order: 9,
  title: 'エラーウィンドウの階段',
  theme: 'theme-retro',
  timeLimit: 24,

  mount(container, api) {
    const ERROR_TEXTS = [
      '致命的な例外 0E が発生しました。',
      '記憶領域 PASSWORD.DLL が応答しません。',
      'エラーを表示するためのエラーが発生しました。',
      'ユーザーはパスワードを忘れすぎています。',
      'タスク「動画を見る」は現在ブロックされています。',
      '警告：このウィンドウを動かすと描画が壊れます。',
      'システムメモリの99.9%がエラー窓で埋まっています。',
    ];

    container.innerHTML = `
      <div id="solitaire-arena" class="solitaire-arena">
        <canvas id="solitaire-canvas" class="solitaire-canvas"></canvas>

        <!-- 奥に埋まっている本物の続行ウィンドウ -->
        <div id="solitaire-target" class="retro-window solitaire-target-win">
          <div class="retro-titlebar">
            <span>✅ 再設定の最終確認</span>
            <span class="retro-close-btn">_</span>
          </div>
          <div class="retro-body" style="text-align:center;">
            <p style="margin:0 0 14px; font-size:13px; line-height:1.5;">
              すべての手続きが完了しました。<br>下のボタンを押してログイン画面へ進んでください。
            </p>
            <button id="btn-real-continue" class="retro-btn" type="button" style="padding:8px 26px; font-size:14px;">
              続行 (C)
            </button>
          </div>
        </div>
      </div>
    `;

    const arena = container.querySelector('#solitaire-arena');
    const canvas = container.querySelector('#solitaire-canvas');
    const ctx = canvas.getContext('2d');
    const realContinueBtn = container.querySelector('#btn-real-continue');

    function getArenaSize() {
      const rect = arena.getBoundingClientRect();
      return {
        width: rect.width > 100 ? rect.width : window.innerWidth,
        height: rect.height > 100 ? rect.height : Math.max(400, window.innerHeight - 54),
      };
    }

    function resizeCanvas() {
      const { width, height } = getArenaSize();
      canvas.width = width;
      canvas.height = height;
    }
    resizeCanvas();

    // Canvas上にソリティア風のレトロウィンドウ残像を描画
    function stampWindowTrail(x, y, w, h, titleText) {
      // 外枠
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(x, y, w, h);
      // 3Dベベル
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();

      ctx.strokeStyle = '#404040';
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.stroke();

      // 赤いタイトルバー
      ctx.fillStyle = '#990000';
      ctx.fillRect(x + 3, y + 3, w - 6, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px "MS UI Gothic", sans-serif';
      ctx.fillText(titleText, x + 8, y + 18);

      // エラー丸アイコン
      ctx.fillStyle = '#cc0000';
      ctx.beginPath();
      ctx.arc(x + 28, y + 58, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('×', x + 23, y + 63);
    }

    let zTop = 30;
    let activeDrag = null;
    let spawnedCount = 0;

    function createErrorWindow(x, y) {
      spawnedCount += 1;
      const msg = ERROR_TEXTS[Math.floor(Math.random() * ERROR_TEXTS.length)];
      const title = `⚠ ERROR #${String(spawnedCount).padStart(2, '0')}`;

      const win = document.createElement('div');
      win.className = 'retro-window solitaire-error-win';
      win.style.left = `${x}px`;
      win.style.top = `${y}px`;
      win.style.zIndex = String(++zTop);
      win.innerHTML = `
        <div class="retro-titlebar">
          <span>${title}</span>
          <button class="retro-close-btn err-x-btn" type="button">×</button>
        </div>
        <div class="retro-body">
          <div style="display:flex; gap:10px; align-items:flex-start; margin-bottom:12px;">
            <span style="display:inline-flex;width:28px;height:28px;border-radius:50%;background:#cc0000;color:#fff;font-weight:900;align-items:center;justify-content:center;flex-shrink:0;">✕</span>
            <span style="font-size:12.5px; line-height:1.45;">${msg}</span>
          </div>
          <div style="text-align:center;">
            <button class="retro-btn err-ok-btn" type="button">OK</button>
          </div>
        </div>
      `;

      // OK や × を押しても閉じず、むしろ怒って1枚増える理不尽仕様（上限あり）
      const onFakeDismiss = (e) => {
        e.stopPropagation();
        api.sound.retroError();
        if (spawnedCount < 15) {
          const rect = arena.getBoundingClientRect();
          const nx = Math.max(20, Math.min(rect.width - 300, x + 24));
          const ny = Math.max(20, Math.min(rect.height - 170, y + 24));
          createErrorWindow(nx, ny);
        }
      };

      win.querySelector('.err-x-btn').addEventListener('click', onFakeDismiss);
      win.querySelector('.err-ok-btn').addEventListener('click', onFakeDismiss);

      win.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const wRect = win.getBoundingClientRect();
        const aRect = arena.getBoundingClientRect();
        win.style.zIndex = String(++zTop);
        activeDrag = {
          el: win,
          title,
          offsetX: e.clientX - wRect.left,
          offsetY: e.clientY - wRect.top,
          lastTrailX: wRect.left - aRect.left,
          lastTrailY: wRect.top - aRect.top,
        };
        win.setPointerCapture(e.pointerId);
        api.sound.click();
      });

      arena.appendChild(win);
      return win;
    }

    function onPointerMove(e) {
      if (!activeDrag) return;
      const aRect = arena.getBoundingClientRect();
      let nx = e.clientX - aRect.left - activeDrag.offsetX;
      let ny = e.clientY - aRect.top - activeDrag.offsetY;
      nx = Math.max(-140, Math.min(aRect.width - 120, nx));
      ny = Math.max(-20, Math.min(aRect.height - 60, ny));

      activeDrag.el.style.left = `${nx}px`;
      activeDrag.el.style.top = `${ny}px`;

      // 一定距離動くたびにソリティア残像を焼き付ける！
      const dist = Math.hypot(nx - activeDrag.lastTrailX, ny - activeDrag.lastTrailY);
      if (dist >= 14) {
        stampWindowTrail(
          activeDrag.lastTrailX,
          activeDrag.lastTrailY,
          activeDrag.el.offsetWidth,
          activeDrag.el.offsetHeight,
          activeDrag.title
        );
        activeDrag.lastTrailX = nx;
        activeDrag.lastTrailY = ny;
      }
    }

    function onPointerUp(e) {
      if (!activeDrag) return;
      try { activeDrag.el.releasePointerCapture(e.pointerId); } catch (_) {}
      activeDrag = null;
    }

    // 中央の「続行」ウィンドウを完全に覆うようにエラー窓を階段状に初期生成
    const initSize = getArenaSize();
    const cx = initSize.width / 2 - 140;
    const cy = initSize.height / 2 - 72;
    const initialCount = 9;
    for (let i = 0; i < initialCount; i++) {
      const offset = (i - 4) * 18;
      createErrorWindow(
        Math.max(10, Math.min(initSize.width - 290, cx + offset)),
        Math.max(10, Math.min(initSize.height - 160, cy + offset * 0.7))
      );
    }
    api.sound.retroError();

    realContinueBtn.addEventListener('click', () => {
      // ステージ10の「静寂」へ入るためここは静かに完了させる
      api.complete();
    });

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', resizeCanvas);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', resizeCanvas);
    };
  },
});
