/**
 * ステージ6: 逃げる入力欄（中盤・バグ開始）
 * 認証コードを時間内に打つが、入力欄が動き回り
 * カーソルが枠から外れると即フォーカス解除される。
 * クリック／追従し直しながら打ち切る！
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage06_runaway',
  slot: 'mid',
  order: 6,
  title: '逃げる入力欄',
  theme: 'theme-glitch',
  timeLimit: 22,
  imeCheck: true,

  mount(container, api) {
    const CODES = ['NOTABOT9', 'RECOVER7', 'GLITCH42', 'SYSTEM88', 'UNLOCK24'];
    const targetCode = CODES[Math.floor(Math.random() * CODES.length)];

    container.innerHTML = `
      <div id="runaway-arena" class="runaway-arena">
        <div class="runaway-prompt">
          <div style="font-size:12.5px; color:#f9a8d4; font-weight:700;">
            ⚠ UI異常を検知：カーソルが入力欄から外れるとフォーカスが切れます！
          </div>
          <div class="runaway-code">${targetCode}</div>
          <div id="runaway-progress" style="font-size:12px; color:#cbd5e1; margin-top:4px;">
            0 / ${targetCode.length} 文字一致（大文字小文字は区別なし）
          </div>
        </div>

        <div id="runaway-box" class="runaway-box">
          <div id="runaway-status" class="runaway-status">✕ クリックしてフォーカス＆カーソルで追従！</div>
          <input
            id="runaway-input"
            class="win-input mono"
            type="text"
            maxlength="${targetCode.length + 2}"
            placeholder="ここをクリックして入力"
            autocomplete="off"
          />
        </div>
      </div>
    `;

    const arena = container.querySelector('#runaway-arena');
    const box = container.querySelector('#runaway-box');
    const statusEl = container.querySelector('#runaway-status');
    const progressEl = container.querySelector('#runaway-progress');
    const input = container.querySelector('#runaway-input');

    const aRect = arena.getBoundingClientRect();
    const initW = aRect.width > 100 ? aRect.width : window.innerWidth;
    const initH = aRect.height > 100 ? aRect.height : Math.max(400, window.innerHeight - 54);
    let x = Math.max(40, initW / 2 - 160);
    let y = Math.max(150, initH / 2 - 20);
    let vx = (Math.random() < 0.5 ? 1 : -1) * 2.4;
    let vy = (Math.random() < 0.5 ? 1 : -1) * 1.85;
    let pointerX = -9999;
    let pointerY = -9999;
    let rafId = null;
    let nextJitterAt = performance.now() + 1400;

    function updatePosition() {
      box.style.left = `${x}px`;
      box.style.top = `${y}px`;
    }

    function setFocusedVisual(focused) {
      box.classList.toggle('focused', focused);
      statusEl.textContent = focused
        ? '● フォーカス中！枠内にカーソルを保ちながらタイプ！'
        : '✕ フォーカス解除！クリックして追従し直せ！';
    }

    function onMouseMove(e) {
      pointerX = e.clientX;
      pointerY = e.clientY;
    }

    input.addEventListener('focus', () => {
      setFocusedVisual(true);
      api.sound.click();
    });

    input.addEventListener('blur', () => {
      setFocusedVisual(false);
    });

    box.addEventListener('mousedown', (e) => {
      if (e.target !== input) {
        e.preventDefault();
        input.focus();
      }
    });

    input.addEventListener('input', () => {
      api.sound.type();
      const val = input.value.trim().toUpperCase();
      let matched = 0;
      for (let i = 0; i < Math.min(val.length, targetCode.length); i++) {
        if (val[i] === targetCode[i]) matched += 1;
        else break;
      }
      progressEl.textContent = `${matched} / ${targetCode.length} 文字一致（大文字小文字は区別なし）`;

      // 文字を打つたびにちょっとだけスピードアップ＆気まぐれバグ反転
      if (Math.random() < 0.35) {
        vx = -vx;
        api.sound.glitch();
      }

      if (val === targetCode) {
        api.complete();
      }
    });

    function tick(now) {
      const rect = arena.getBoundingClientRect();
      const bW = box.offsetWidth;
      const bH = box.offsetHeight;
      const minY = 135; // 上のプロンプトに重ならないようにする
      const maxX = Math.max(16, rect.width - bW - 16);
      const maxY = Math.max(minY + 10, rect.height - bH - 16);

      if (now >= nextJitterAt) {
        nextJitterAt = now + 1300 + Math.random() * 1100;
        const speed = 2.6 + Math.random() * 1.1;
        const angle = Math.random() * Math.PI * 2;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
      }

      x += vx;
      y += vy;

      if (x <= 16) { x = 16; vx = Math.abs(vx); }
      if (x >= maxX) { x = maxX; vx = -Math.abs(vx); }
      if (y <= minY) { y = minY; vy = Math.abs(vy); }
      if (y >= maxY) { y = maxY; vy = -Math.abs(vy); }

      updatePosition();

      // カーソルがボックス枠から外れていたら即フォーカス解除！
      if (document.activeElement === input) {
        const bRect = box.getBoundingClientRect();
        const inside =
          pointerX >= bRect.left &&
          pointerX <= bRect.right &&
          pointerY >= bRect.top &&
          pointerY <= bRect.bottom;
        if (!inside) {
          input.blur();
          api.sound.dodge();
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('mousemove', onMouseMove);
    updatePosition();
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
    };
  },
});
