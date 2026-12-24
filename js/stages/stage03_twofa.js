/**
 * ステージ3: 遠すぎる二段階認証（序盤・現代風）
 * 画面端に超極小のスマホ画像。虫眼鏡をドラッグして拡大し、届いた6桁コードを読んで入力。
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage03_twofa',
  slot: 'early',
  order: 3,
  title: '遠すぎる二段階認証',
  theme: 'theme-modern',
  timeLimit: 24,
  imeCheck: true,

  mount(container, api) {
    const code = String(Math.floor(100000 + Math.random() * 900000));

    // スマホは画面四隅のどこか（中央のログインカードから遠い端）にランダム配置
    const corners = [
      { left: '28px', top: '34px' },
      { right: '34px', top: '38px' },
      { left: '34px', bottom: '34px' },
      { right: '38px', bottom: '36px' },
    ];
    const phoneCorner = corners[Math.floor(Math.random() * corners.length)];
    const phoneStyle = Object.entries(phoneCorner).map(([k, v]) => `${k}:${v}`).join(';');

    container.innerHTML = `
      <div class="modern-card" style="z-index:20;">
        <h2 class="card-title">二段階認証コードの入力</h2>
        <p class="sub-text">登録済みのスマートフォンに6桁の認証コードを送信しました。<br>画面のどこかにあるスマホを<strong>虫眼鏡をドラッグ</strong>して確認してください。</p>
        <form id="twofa-form" autocomplete="off">
          <input
            id="twofa-input"
            class="win-input mono"
            type="text"
            inputmode="numeric"
            maxlength="6"
            placeholder="6桁のコード"
            autocomplete="off"
          />
          <div style="margin-top:14px;">
            <button class="win-btn" type="submit">認証する</button>
          </div>
        </form>
      </div>

      <div id="twofa-field" class="twofa-playfield">
        <div id="tiny-phone" class="tiny-phone" style="${phoneStyle}" title="あなたのスマホ（遠い）">
          <div class="tiny-phone-screen">
            <div class="tiny-phone-dot"></div>
          </div>
        </div>

        <div id="magnifier" class="magnifier" style="left: 110px; top: 120px;">
          <div class="magnifier-lens-inner">
            <div id="mag-hint" class="magnifier-hint">🔍 ドラッグして<br>極小スマホを探せ</div>
            <div id="zoomed-phone" class="zoomed-phone-view hidden">
              <div style="font-size:9px; color:#94a3b8; display:flex; justify-content:space-between;">
                <span>📶 5G</span>
                <span>🔋 2%</span>
              </div>
              <div class="zoomed-phone-sms">
                <div style="font-size:9px; color:#64748b; font-weight:700;">SMS 認証コード</div>
                <div id="zoomed-code-text" class="zoomed-phone-code">${code}</div>
              </div>
            </div>
          </div>
          <div class="magnifier-handle"></div>
        </div>
      </div>
    `;

    const field = container.querySelector('#twofa-field');
    const tinyPhone = container.querySelector('#tiny-phone');
    const mag = container.querySelector('#magnifier');
    const magHint = container.querySelector('#mag-hint');
    const zoomedPhone = container.querySelector('#zoomed-phone');
    const form = container.querySelector('#twofa-form');
    const input = container.querySelector('#twofa-input');

    // 虫眼鏡をカードと被りにくい初期位置に調整
    const startX = Math.max(24, Math.min(window.innerWidth - 200, window.innerWidth * 0.14));
    const startY = Math.max(24, Math.min(window.innerHeight - 260, window.innerHeight * 0.25));
    mag.style.left = `${startX}px`;
    mag.style.top = `${startY}px`;

    let dragging = false;
    let offsetX = 0;
    let offsetY = 0;

    function updateZoomCheck() {
      const pRect = tinyPhone.getBoundingClientRect();
      const mRect = mag.getBoundingClientRect();
      const px = pRect.left + pRect.width / 2;
      const py = pRect.top + pRect.height / 2;
      const mx = mRect.left + mRect.width / 2;
      const my = mRect.top + mRect.height / 2;
      const dist = Math.hypot(px - mx, py - my);

      if (dist < 62) {
        magHint.classList.add('hidden');
        zoomedPhone.classList.remove('hidden');
        // 中心からズレるほど少しぼやけてリアリティ演出
        const blur = Math.max(0, (dist - 18) / 14);
        zoomedPhone.style.filter = `blur(${blur.toFixed(1)}px)`;
        zoomedPhone.style.transform = `translate(${(px - mx) * 0.55}px, ${(py - my) * 0.55}px)`;
      } else {
        magHint.classList.remove('hidden');
        zoomedPhone.classList.add('hidden');
      }
    }

    function onPointerDown(e) {
      dragging = true;
      const mRect = mag.getBoundingClientRect();
      offsetX = e.clientX - mRect.left;
      offsetY = e.clientY - mRect.top;
      mag.setPointerCapture(e.pointerId);
      api.sound.click();
    }

    function onPointerMove(e) {
      if (!dragging) return;
      const fRect = field.getBoundingClientRect();
      let nx = e.clientX - fRect.left - offsetX;
      let ny = e.clientY - fRect.top - offsetY;
      nx = Math.max(-20, Math.min(fRect.width - mag.offsetWidth + 20, nx));
      ny = Math.max(-20, Math.min(fRect.height - mag.offsetHeight + 20, ny));
      mag.style.left = `${nx}px`;
      mag.style.top = `${ny}px`;
      updateZoomCheck();
    }

    function onPointerUp(e) {
      if (!dragging) return;
      dragging = false;
      try { mag.releasePointerCapture(e.pointerId); } catch (_) {}
      updateZoomCheck();
    }

    mag.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    input.addEventListener('input', () => {
      api.sound.type();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim() === code) {
        api.complete();
      } else {
        api.fail('二段階認証コードが一致しません');
      }
    });

    updateZoomCheck();

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  },
});
