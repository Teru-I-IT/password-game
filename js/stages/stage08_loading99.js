/**
 * ステージ8: 読み込みバー99%（終盤・レトロ崩壊）
 * レトロOS風ウィンドウで読み込みバーが99%でピタッと止まる。
 * バーの先端をマウスでドラッグして物理的に100%まで引っ張り切る！
 * 途中で放すとバネのように99%へ戻る。
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage08_loading99',
  slot: 'late',
  order: 8,
  title: '読み込みバー99%',
  theme: 'theme-retro',
  timeLimit: 18,

  mount(container, api) {
    // 見た目の幅: 70%地点を「99%」とし、残り30%を重いバネ区間にする
    const BASE_POS = 70;
    let currentPos = 15;
    let isReadyToPull = false;
    let isDragging = false;
    let dragStartMouseX = 0;
    let dragStartPos = BASE_POS;
    let velocity = 0;
    let rafId = null;
    let cleared = false;

    container.innerHTML = `
      <div class="retro-window loading99-window">
        <div class="retro-titlebar">
          <span>⚙️ パスワード再設定ウィザード 98</span>
          <button id="retro-fake-close" class="retro-close-btn" type="button">×</button>
        </div>
        <div class="retro-body">
          <div style="display:flex; align-items:center; gap:14px; margin-bottom:10px;">
            <div style="font-size:34px;">💾</div>
            <div>
              <div style="font-weight:700; font-size:15px;">新しいパスワードをレジストリに書き込んでいます...</div>
              <div id="l99-eta" style="font-size:12px; color:#333; margin-top:3px;">残り時間: 計算中...</div>
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:700; margin-top:12px;">
            <span id="l99-status">読み込み中...</span>
            <span id="l99-pct">15%</span>
          </div>

          <div id="l99-track" class="retro-progress-track">
            <span class="retro-goal-marker">▼ 100%</span>
            <div id="l99-fill" class="retro-progress-fill" style="width:15%;"></div>
            <div id="l99-handle" class="retro-drag-handle hidden" style="left:calc(70% - 12px);" title="右へ力いっぱい引っ張れ！">
              ‖
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:16px;">
            <span id="l99-hint" style="font-size:12px; color:#555;">しばらくお待ちください...</span>
            <button id="l99-cancel" class="retro-btn" type="button">キャンセル</button>
          </div>
        </div>
      </div>
    `;

    const track = container.querySelector('#l99-track');
    const fill = container.querySelector('#l99-fill');
    const handle = container.querySelector('#l99-handle');
    const pctEl = container.querySelector('#l99-pct');
    const etaEl = container.querySelector('#l99-eta');
    const statusEl = container.querySelector('#l99-status');
    const hintEl = container.querySelector('#l99-hint');
    const cancelBtn = container.querySelector('#l99-cancel');
    const fakeClose = container.querySelector('#retro-fake-close');

    function renderBar() {
      const clamped = Math.max(10, Math.min(100, currentPos));
      fill.style.width = `${clamped}%`;
      handle.style.left = `calc(${clamped}% - 12px)`;

      if (!isReadyToPull) {
        const displayPct = Math.min(99, Math.floor((clamped / BASE_POS) * 99));
        pctEl.textContent = `${displayPct}%`;
      } else if (clamped >= 99.5) {
        pctEl.textContent = '100%';
      } else {
        // 70%〜100% の物理距離を 99.00%〜99.99% として表示する理不尽感
        const frac = Math.max(0, (clamped - BASE_POS) / (100 - BASE_POS));
        const sub = Math.min(99, Math.floor(frac * 99));
        pctEl.textContent = `99.${String(sub).padStart(2, '0')}%`;
      }

      // 強く引っ張っている時はプルプル震える
      if (isDragging && clamped > BASE_POS + 4) {
        const shake = (clamped - BASE_POS) * 0.12;
        track.style.transform = `translate(${(Math.random() - 0.5) * shake}px, ${(Math.random() - 0.5) * shake}px)`;
      } else {
        track.style.transform = '';
      }
    }

    function onPointerDown(e) {
      if (!isReadyToPull || cleared) return;
      isDragging = true;
      dragStartMouseX = e.clientX;
      dragStartPos = currentPos;
      velocity = 0;
      handle.classList.add('dragging');
      handle.setPointerCapture(e.pointerId);
      api.sound.click();
    }

    function onPointerMove(e) {
      if (!isDragging || cleared) return;
      const tRect = track.getBoundingClientRect();
      const deltaPx = e.clientX - dragStartMouseX;
      // バネの重み：右に引っ張るほど抵抗が強くなり、実際のマウス移動量の約42%しか進まない
      const rawDeltaPct = (deltaPx / tRect.width) * 100;
      const resistedDelta = rawDeltaPct > 0 ? rawDeltaPct * 0.48 : rawDeltaPct * 0.8;
      currentPos = Math.max(BASE_POS - 6, Math.min(100, dragStartPos + resistedDelta));

      if (currentPos >= 99.4) {
        cleared = true;
        isDragging = false;
        handle.classList.remove('dragging');
        currentPos = 100;
        renderBar();
        statusEl.textContent = '書き込み完了！';
        etaEl.textContent = '残り時間: 0 秒（力技で解決）';
        api.complete();
        return;
      }
      renderBar();
    }

    function onPointerUp(e) {
      if (!isDragging || cleared) return;
      isDragging = false;
      handle.classList.remove('dragging');
      try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
      api.sound.spring();
      hintEl.textContent = '放すとバネで戻ります！右端の100%まで一気に引っ張り切れ！';
      hintEl.style.color = '#b91c1c';
    }

    cancelBtn.addEventListener('click', () => {
      api.sound.retroError();
      hintEl.textContent = 'キャンセルできません。バーの先端をドラッグして100%にしてください。';
    });

    fakeClose.addEventListener('click', () => {
      api.sound.retroError();
    });

    handle.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    function tick() {
      if (cleared) return;

      if (!isReadyToPull) {
        // 最初はスーッと99%まで進んでピタッと止まる
        currentPos += (BASE_POS - currentPos) * 0.14 + 0.9;
        if (currentPos >= BASE_POS) {
          currentPos = BASE_POS;
          isReadyToPull = true;
          handle.classList.remove('hidden');
          api.sound.retroError();
          statusEl.textContent = '応答なし（99%で停止）';
          etaEl.textContent = '残り時間: 約 99,999 年 11 ヶ月';
          hintEl.textContent = 'ヒント：バーの先端（‖）を掴んで右の100%まで物理的に引っ張れ！';
          hintEl.style.color = '#000080';
          hintEl.style.fontWeight = '700';
        }
        renderBar();
      } else if (!isDragging) {
        // ドラッグを放している時はバネ物理でBASE_POSへビヨーンと戻る
        const force = (BASE_POS - currentPos) * 0.24;
        velocity = (velocity + force) * 0.72;
        currentPos += velocity;
        if (Math.abs(BASE_POS - currentPos) < 0.08 && Math.abs(velocity) < 0.08) {
          currentPos = BASE_POS;
          velocity = 0;
        }
        renderBar();
      } else {
        // ドラッグ中も微かに引き戻す張力（油断するとズルズル戻る）
        currentPos = Math.max(BASE_POS, currentPos - 0.08);
        renderBar();
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  },
});
