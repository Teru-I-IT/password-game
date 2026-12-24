/**
 * ステージ2: 画像認証（信号機を選べ）（序盤・現代風）
 * 3×3タイルから「信号機」をすべて選んで認証。
 * 選んだ瞬間に別のマスへ逃げたり、紛らわしい偽物（3色団子・信号ロボットなど）が混ざる。
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage02_captcha',
  slot: 'early',
  order: 2,
  title: '画像認証（信号機）',
  theme: 'theme-modern',
  timeLimit: 20,

  mount(container, api) {
    // SVG イラストファクトリ
    const ICONS = {
      traffic1: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#bae6fd"/>
          <rect x="46" y="72" width="8" height="28" fill="#475569"/>
          <rect x="33" y="14" width="34" height="62" rx="7" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
          <circle cx="50" cy="28" r="7.5" fill="#ef4444"/>
          <circle cx="50" cy="45" r="7.5" fill="#facc15"/>
          <circle cx="50" cy="62" r="7.5" fill="#22c55e"/>
        </svg>`,
      traffic2: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#e0f2fe"/>
          <rect x="0" y="45" width="24" height="8" fill="#64748b"/>
          <rect x="20" y="31" width="66" height="34" rx="7" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
          <circle cx="36" cy="48" r="8" fill="#22c55e"/>
          <circle cx="53" cy="48" r="8" fill="#facc15"/>
          <circle cx="70" cy="48" r="8" fill="#ef4444"/>
        </svg>`,
      traffic3: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#fde68a"/>
          <rect x="46" y="74" width="8" height="26" fill="#334155"/>
          <rect x="34" y="16" width="32" height="60" rx="6" fill="#334155" stroke="#0f172a" stroke-width="3"/>
          <circle cx="50" cy="30" r="7" fill="#ef4444"/>
          <circle cx="50" cy="46" r="7" fill="#fde047"/>
          <circle cx="50" cy="62" r="7" fill="#4ade80"/>
        </svg>`,
      // 偽物1: 三色団子
      dango: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#fef3c7"/>
          <line x1="50" y1="12" x2="50" y2="94" stroke="#b45309" stroke-width="5" stroke-linecap="round"/>
          <circle cx="50" cy="28" r="13" fill="#f9a8d4" stroke="#db2777" stroke-width="2"/>
          <circle cx="50" cy="50" r="13" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
          <circle cx="50" cy="72" r="13" fill="#86efac" stroke="#16a34a" stroke-width="2"/>
        </svg>`,
      // 偽物2: 信号カラー縦型アイス
      icecream: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#fce7f3"/>
          <polygon points="36,64 64,64 50,94" fill="#d97706"/>
          <circle cx="50" cy="56" r="13" fill="#4ade80"/>
          <circle cx="50" cy="39" r="13" fill="#fde047"/>
          <circle cx="50" cy="23" r="12" fill="#f87171"/>
        </svg>`,
      // 偽物3: 3つ目ロボット
      robot: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#e2e8f0"/>
          <line x1="50" y1="8" x2="50" y2="24" stroke="#475569" stroke-width="4"/>
          <circle cx="50" cy="8" r="4" fill="#ef4444"/>
          <rect x="24" y="24" width="52" height="54" rx="8" fill="#64748b" stroke="#334155" stroke-width="3"/>
          <circle cx="37" cy="45" r="6" fill="#ef4444"/>
          <circle cx="50" cy="45" r="6" fill="#facc15"/>
          <circle cx="63" cy="45" r="6" fill="#22c55e"/>
          <rect x="35" y="61" width="30" height="6" rx="3" fill="#0f172a"/>
        </svg>`,
      // 偽物4: 工事コーン
      cone: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#f1f5f9"/>
          <polygon points="50,16 74,80 26,80" fill="#ef4444"/>
          <polygon points="41,42 59,42 63,53 37,53" fill="#ffffff"/>
          <rect x="18" y="80" width="64" height="8" rx="3" fill="#b91c1c"/>
        </svg>`,
      // 偽物5: 自販機
      vending: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#dbeafe"/>
          <rect x="26" y="14" width="48" height="74" rx="4" fill="#dc2626" stroke="#7f1d1d" stroke-width="3"/>
          <rect x="32" y="22" width="36" height="32" fill="#f8fafc"/>
          <circle cx="40" cy="32" r="4" fill="#ef4444"/>
          <circle cx="50" cy="32" r="4" fill="#facc15"/>
          <circle cx="60" cy="32" r="4" fill="#22c55e"/>
          <rect x="34" y="66" width="32" height="12" fill="#1e293b"/>
        </svg>`,
      // 偽物6: ただの標識
      sign: () => `
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          <rect width="100" height="100" fill="#dcfce7"/>
          <rect x="47" y="56" width="6" height="44" fill="#475569"/>
          <polygon points="50,14 82,66 18,66" fill="#facc15" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
          <text x="50" y="57" text-anchor="middle" font-size="30" font-weight="900" fill="#1e293b">!</text>
        </svg>`,
    };

    const items = [
      { key: 'traffic1', isTraffic: true, escapesLeft: 1, selected: false },
      { key: 'traffic2', isTraffic: true, escapesLeft: 1, selected: false },
      { key: 'traffic3', isTraffic: true, escapesLeft: 0, selected: false },
      { key: 'dango', isTraffic: false, escapesLeft: 0, selected: false },
      { key: 'icecream', isTraffic: false, escapesLeft: 0, selected: false },
      { key: 'robot', isTraffic: false, escapesLeft: 0, selected: false },
      { key: 'cone', isTraffic: false, escapesLeft: 0, selected: false },
      { key: 'vending', isTraffic: false, escapesLeft: 0, selected: false },
      { key: 'sign', isTraffic: false, escapesLeft: 0, selected: false },
    ];

    // シャッフル
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }

    container.innerHTML = `
      <div class="modern-card" style="width: min(410px, 94vw);">
        <div class="captcha-header">
          <small>下のタイルからすべて選択してください</small>
          <strong>信号機</strong>
        </div>
        <div id="captcha-grid" class="captcha-grid"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
          <span id="captcha-note" style="font-size:12px; color:#64748b;">※偽物（団子・ロボ等）に注意</span>
          <button id="btn-verify-captcha" class="win-btn" style="width:120px; padding:10px;" type="button">確認</button>
        </div>
      </div>
    `;

    const grid = container.querySelector('#captcha-grid');
    const noteEl = container.querySelector('#captcha-note');
    const verifyBtn = container.querySelector('#btn-verify-captcha');

    function renderGrid(escapedIdx = -1) {
      grid.innerHTML = '';
      items.forEach((item, idx) => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'captcha-tile' + (item.selected ? ' selected' : '') + (idx === escapedIdx ? ' escaped' : '');
        tile.innerHTML = ICONS[item.key]();
        tile.addEventListener('click', () => onTileClick(idx));
        grid.appendChild(tile);
      });
    }

    function onTileClick(idx) {
      const item = items[idx];
      // 本物の信号機で逃走権が残っている場合、未選択の偽物マスへワープ！
      if (item.isTraffic && !item.selected && item.escapesLeft > 0) {
        item.escapesLeft -= 1;
        const swapCandidates = items
          .map((it, i) => ({ it, i }))
          .filter((x) => !x.it.isTraffic && !x.it.selected);
        if (swapCandidates.length > 0) {
          const target = swapCandidates[Math.floor(Math.random() * swapCandidates.length)].i;
          [items[idx], items[target]] = [items[target], items[idx]];
          api.sound.dodge();
          noteEl.textContent = '信号機が別のマスへ逃げた！追いかけろ！';
          noteEl.style.color = '#d97706';
          renderGrid(target);
          return;
        }
      }

      api.sound.click();
      item.selected = !item.selected;
      renderGrid();
    }

    verifyBtn.addEventListener('click', () => {
      const allTrafficSelected = items.every((it) => (it.isTraffic ? it.selected : !it.selected));
      if (allTrafficSelected) {
        api.complete();
      } else {
        const pickedFake = items.some((it) => !it.isTraffic && it.selected);
        api.fail(pickedFake ? 'それは信号機ではありません！' : '信号機をすべて選択してください');
      }
    });

    renderGrid();
    return () => {};
  },
});
