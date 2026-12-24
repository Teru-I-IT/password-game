/**
 * ステージ4: 剥がれる伏せ字（序盤・現代風）
 * 短いお題コードを入力するが、入力した「●」が約1.6秒で重力により下に剥がれ落ちて消える。
 * 全部剥がれ落ちる前に爆速で打ち切ってEnter／送信！
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage04_peeling',
  slot: 'early',
  order: 4,
  title: '剥がれる伏せ字',
  theme: 'theme-modern',
  timeLimit: 18,
  imeCheck: true,

  mount(container, api) {
    const CODES = ['749281', 'UNLOCK', '839104', 'ACCESS', '520917', 'VERIFY'];
    const targetCode = CODES[Math.floor(Math.random() * CODES.length)];
    const PEEL_MS = 1700; // 1.7秒で剥がれ落ちる（爆速タイピングで絶妙に間に合う）

    let entries = []; // { id, char, createdAt, el }
    let nextId = 1;
    let hasTypedAny = false;
    let rafId = null;
    const fallingDots = [];

    container.innerHTML = `
      <div class="modern-card wide">
        <h2 class="card-title">ワンタイムコードを入力</h2>
        <p class="sub-text">下のコードを<strong>半角</strong>で入力して <strong>Enter</strong>（または送信）を押してください。<br>※入力した伏せ字（●）は接着剤が弱いためすぐ剥がれ落ちます。</p>

        <div class="peel-target-box" aria-label="入力するコード">${targetCode}</div>

        <div id="peel-stage" class="peel-input-stage" tabindex="0">
          <div id="peel-dots-wrap" style="display:flex; align-items:center; gap:10px;"></div>
          <div class="peel-caret"></div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span id="peel-hint" style="font-size:12.5px; color:#64748b;">直接キーボードでタイプして Enter で送信！</span>
          <button id="btn-peel-submit" class="win-btn" style="width:140px;" type="button">送信 (Enter)</button>
        </div>
      </div>
    `;

    const stageEl = container.querySelector('#peel-stage');
    const dotsWrap = container.querySelector('#peel-dots-wrap');
    const submitBtn = container.querySelector('#btn-peel-submit');

    function spawnFallingDot(rect) {
      const el = document.createElement('div');
      el.className = 'peel-falling-dot';
      el.textContent = '●';
      el.style.left = `${rect.left}px`;
      el.style.top = `${rect.top}px`;
      document.body.appendChild(el);
      fallingDots.push({
        el,
        x: rect.left,
        y: rect.top,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -1.5,
        rot: 0,
        vrot: (Math.random() - 0.5) * 14,
      });
    }

    function submitCheck() {
      const currentStr = entries.map((e) => e.char).join('');
      if (currentStr.toUpperCase() === targetCode.toUpperCase()) {
        api.complete();
      } else {
        api.fail(`コードが足りません（現在 ${currentStr.length}/${targetCode.length} 文字）`);
      }
    }

    function onKeyDown(e) {
      if (e.isComposing || e.key === 'Process' || e.keyCode === 229) {
        api.showImeWarning();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        submitCheck();
        return;
      }

      if (e.key === 'Backspace') {
        e.preventDefault();
        const popped = entries.pop();
        if (popped && popped.el) popped.el.remove();
        return;
      }

      if (e.key.length === 1) {
        if (/[^\x00-\x7F]/.test(e.key)) {
          api.showImeWarning();
          return;
        }
        if (!/^[a-zA-Z0-9]$/.test(e.key)) return;
        e.preventDefault();
        if (entries.length >= targetCode.length + 2) return;

        hasTypedAny = true;
        api.sound.type();

        const dotEl = document.createElement('span');
        dotEl.className = 'peel-dot';
        dotEl.textContent = '●';
        dotsWrap.appendChild(dotEl);

        entries.push({
          id: nextId++,
          char: e.key.toUpperCase(),
          createdAt: performance.now(),
          el: dotEl,
        });

        // ぴったり一致したらそのままEnter押下を待つか、親切ヒントを出す
        const currentStr = entries.map((en) => en.char).join('');
        if (currentStr === targetCode) {
          stageEl.style.borderColor = '#16a34a';
        }
      }
    }

    function tick(now) {
      // 剥がれ判定
      let peeledAny = false;
      for (let i = entries.length - 1; i >= 0; i--) {
        const entry = entries[i];
        const age = now - entry.createdAt;
        if (age >= PEEL_MS) {
          const rect = entry.el.getBoundingClientRect();
          spawnFallingDot(rect);
          entry.el.remove();
          entries.splice(i, 1);
          peeledAny = true;
        } else if (age >= PEEL_MS * 0.62) {
          entry.el.classList.add('wobble');
        }
      }

      if (peeledAny) {
        api.sound.peel();
        stageEl.style.borderColor = '';
        if (hasTypedAny && entries.length === 0) {
          api.fail('入力した伏せ字がすべて剥がれ落ちました');
          return;
        }
      }

      // 物理落下アニメーション
      for (let i = fallingDots.length - 1; i >= 0; i--) {
        const d = fallingDots[i];
        d.vy += 0.68;
        d.x += d.vx;
        d.y += d.vy;
        d.rot += d.vrot;
        d.el.style.left = `${d.x}px`;
        d.el.style.top = `${d.y}px`;
        d.el.style.transform = `rotate(${d.rot}deg)`;
        if (d.y > window.innerHeight + 60) {
          d.el.remove();
          fallingDots.splice(i, 1);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    window.addEventListener('keydown', onKeyDown);
    submitBtn.addEventListener('click', submitCheck);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      fallingDots.forEach((d) => d.el.remove());
    };
  },
});
