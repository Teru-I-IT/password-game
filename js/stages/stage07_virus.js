/**
 * ステージ7: ウイルス撃退（中盤・妨害激化）
 * 画面に湧いてログイン画面を侵食してくるウイルスに書かれた英単語を爆速タイピングで駆除！
 * 侵食100% または 時間切れでミス。規定数撃退でクリア。
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage07_virus',
  slot: 'mid',
  order: 7,
  title: 'ウイルス撃退',
  theme: 'theme-glitch',
  timeLimit: 26,
  imeCheck: true,

  mount(container, api) {
    const TARGET_KILLS = 7;
    const WORD_POOL = [
      'BUG', 'WORM', 'SPAM', 'HACK', 'CRASH',
      'VIRUS', 'ERROR', 'TROJAN', 'GLITCH', 'PHISH',
      'LEAK', 'ROOT', 'MALWARE', 'SPY', 'BOMB',
    ];
    const ICONS = ['👾', '🦠', '💀', '🐛', '⚠️'];

    let kills = 0;
    let infection = 0;
    let viruses = []; // { id, word, typedLen, el, wordEl, x, y, vx, vy }
    let lockedId = null;
    let nextId = 1;
    let spawnTimer = null;
    let rafId = null;
    let lastTime = performance.now();

    container.innerHTML = `
      <div id="virus-arena" class="virus-arena">
        <div class="virus-hud-panel">
          <div class="virus-meter-row">
            <span style="color:#fca5a5;">☣ システム侵食度: <span id="virus-inf-pct">0%</span></span>
            <span style="color:#22d3ee;">駆除数: <span id="virus-kill-count">0</span> / ${TARGET_KILLS}</span>
          </div>
          <div class="virus-meter-bg">
            <div id="virus-inf-fill" class="virus-meter-fill"></div>
          </div>
          <div style="font-size:12px; color:#cbd5e1; margin-top:6px; text-align:center;">
            ウイルスの英単語をキーボードでそのままタイプして駆除しろ！（半角英数）
          </div>
        </div>
      </div>
    `;

    const arena = container.querySelector('#virus-arena');
    const infPctEl = container.querySelector('#virus-inf-pct');
    const infFillEl = container.querySelector('#virus-inf-fill');
    const killEl = container.querySelector('#virus-kill-count');

    function pickUniqueWord() {
      const usedFirst = new Set(viruses.map((v) => v.word[0]));
      const candidates = WORD_POOL.filter((w) => !usedFirst.has(w[0]));
      const pool = candidates.length > 0 ? candidates : WORD_POOL;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    function updateVirusWordDom(v) {
      const typed = v.word.slice(0, v.typedLen);
      const rest = v.word.slice(v.typedLen);
      v.wordEl.innerHTML = `<span class="typed">${typed}</span><span class="rest">${rest}</span>`;
      v.el.classList.toggle('locked', v.id === lockedId);
    }

    function spawnVirus() {
      if (viruses.length >= 4) return;
      if (kills + viruses.length >= TARGET_KILLS + 2) return;

      const aRect = arena.getBoundingClientRect();
      const arenaW = aRect.width > 100 ? aRect.width : window.innerWidth;
      const arenaH = aRect.height > 100 ? aRect.height : Math.max(400, window.innerHeight - 54);
      const word = pickUniqueWord();
      const icon = ICONS[Math.floor(Math.random() * ICONS.length)];

      const el = document.createElement('div');
      el.className = 'virus-entity';
      el.innerHTML = `
        <div class="virus-icon">${icon}</div>
        <div class="virus-word"></div>
      `;
      arena.appendChild(el);

      const x = 40 + Math.random() * Math.max(80, arenaW - 240);
      const y = 135 + Math.random() * Math.max(80, arenaH - 260);
      const vx = (Math.random() - 0.5) * 1.4;
      const vy = (Math.random() - 0.5) * 1.1;

      const v = {
        id: nextId++,
        word,
        typedLen: 0,
        el,
        wordEl: el.querySelector('.virus-word'),
        x,
        y,
        vx,
        vy,
      };
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      updateVirusWordDom(v);
      viruses.push(v);
      api.sound.glitch();
    }

    function destroyVirus(v) {
      v.el.remove();
      viruses = viruses.filter((item) => item.id !== v.id);
      if (lockedId === v.id) lockedId = null;
      kills += 1;
      infection = Math.max(0, infection - 8);
      killEl.textContent = String(kills);
      api.sound.killVirus();

      if (kills >= TARGET_KILLS) {
        api.complete();
      } else if (viruses.length === 0) {
        spawnVirus();
      }
    }

    function onKeyDown(e) {
      if (e.isComposing || e.key === 'Process' || e.keyCode === 229) {
        api.showImeWarning();
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length !== 1) return;
      if (/[^\x00-\x7F]/.test(e.key)) {
        api.showImeWarning();
        return;
      }
      if (!/^[a-zA-Z]$/.test(e.key)) return;

      e.preventDefault();
      const ch = e.key.toUpperCase();

      // ロック中のウイルスがあるか確認
      let target = viruses.find((v) => v.id === lockedId);
      if (!target) {
        // 頭文字一致のウイルスを探してロックオン
        target = viruses.find((v) => v.word[0] === ch);
        if (!target) {
          api.sound.error();
          return;
        }
        lockedId = target.id;
      }

      if (target.word[target.typedLen] === ch) {
        target.typedLen += 1;
        api.sound.type();
        updateVirusWordDom(target);
        if (target.typedLen >= target.word.length) {
          destroyVirus(target);
        }
      } else {
        api.sound.error();
        target.el.classList.remove('shake');
        void target.el.offsetWidth;
        target.el.classList.add('shake');
      }
    }

    function tick(now) {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      const aRect = arena.getBoundingClientRect();

      // ウイルス移動＆侵食度上昇
      infection += viruses.length * 4.2 * dt;
      infPctEl.textContent = `${Math.min(100, Math.floor(infection))}%`;
      infFillEl.style.width = `${Math.min(100, infection)}%`;

      if (infection >= 100) {
        api.fail('システムがウイルスに完全侵食されました');
        return;
      }

      viruses.forEach((v) => {
        v.x += v.vx;
        v.y += v.vy;
        const maxX = Math.max(20, aRect.width - v.el.offsetWidth - 20);
        const maxY = Math.max(130, aRect.height - v.el.offsetHeight - 20);
        if (v.x < 20) { v.x = 20; v.vx = Math.abs(v.vx); }
        if (v.x > maxX) { v.x = maxX; v.vx = -Math.abs(v.vx); }
        if (v.y < 130) { v.y = 130; v.vy = Math.abs(v.vy); }
        if (v.y > maxY) { v.y = maxY; v.vy = -Math.abs(v.vy); }
        v.el.style.left = `${v.x}px`;
        v.el.style.top = `${v.y}px`;
      });

      rafId = requestAnimationFrame(tick);
    }

    // 初期湧き
    spawnVirus();
    setTimeout(spawnVirus, 650);
    spawnTimer = setInterval(spawnVirus, 1850);
    window.addEventListener('keydown', onKeyDown);
    rafId = requestAnimationFrame(tick);

    return () => {
      clearInterval(spawnTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
    };
  },
});
