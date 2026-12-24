/**
 * ステージ1: ロボット確認＆秘密の質問（序盤・現代風）
 * 1. 「私はロボットではありません」チェックボックスがカーソルから逃げる
 * 2. チェック成功後、超簡単な秘密の質問の3択が高速シャッフルされる
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage01_robot',
  slot: 'early',
  order: 1,
  title: 'ロボット確認＆秘密の質問',
  theme: 'theme-modern',
  timeLimit: 18,

  mount(container, api) {
    const QUESTIONS = [
      { q: 'あなたが今住んでいる星は？', correct: '地球', wrongs: ['火星', '木星'] },
      { q: '1 + 1 の答えは？', correct: '2', wrongs: ['11', '田'] },
      { q: '猫の鳴き声として正しいものは？', correct: 'ニャー', wrongs: ['ガオー', 'ブーン'] },
      { q: '赤信号のとき、渡っていい？', correct: 'ダメ', wrongs: ['全力疾走', '気分次第'] },
    ];
    const picked = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];

    let dodgeCount = 0;
    const maxDodges = 4;
    let checked = false;
    let shuffleInterval = null;
    let optionList = [
      { label: picked.correct, ok: true },
      { label: picked.wrongs[0], ok: false },
      { label: picked.wrongs[1], ok: false },
    ];

    container.innerHTML = `
      <div class="modern-card wide">
        <h2 class="card-title">本人確認を行っています</h2>
        <p class="sub-text">まず「ロボットではない」ことを証明し、秘密の質問に答えてください。</p>

        <div id="robot-arena" class="robot-arena">
          <div id="recaptcha-box" class="recaptcha-box" style="left: 120px; top: 44px;">
            <div class="recaptcha-left">
              <span id="recaptcha-check" class="recaptcha-check"></span>
              <span>私はロボットではありません</span>
            </div>
            <div class="recaptcha-logo">
              <strong>reBOT</strong><br>確認
            </div>
          </div>
        </div>

        <div id="secret-q-box" class="secret-question-box hidden">
          <p class="secret-question-text">秘密の質問：${picked.q}</p>
          <div id="shuffle-options" class="shuffle-options"></div>
        </div>
      </div>
    `;

    const arena = container.querySelector('#robot-arena');
    const box = container.querySelector('#recaptcha-box');
    const checkEl = container.querySelector('#recaptcha-check');
    const secretBox = container.querySelector('#secret-q-box');
    const optionsWrap = container.querySelector('#shuffle-options');

    function moveBoxAway(pointerX, pointerY) {
      const aRect = arena.getBoundingClientRect();
      const bW = box.offsetWidth;
      const bH = box.offsetHeight;
      const maxX = Math.max(8, aRect.width - bW - 8);
      const maxY = Math.max(8, aRect.height - bH - 8);

      let bestX = 8;
      let bestY = 8;
      let bestDist = -1;
      for (let i = 0; i < 10; i++) {
        const cx = 8 + Math.random() * (maxX - 8);
        const cy = 8 + Math.random() * (maxY - 8);
        const d = Math.hypot(cx + bW / 2 - pointerX, cy + bH / 2 - pointerY);
        if (d > bestDist) {
          bestDist = d;
          bestX = cx;
          bestY = cy;
        }
      }
      box.style.left = `${bestX}px`;
      box.style.top = `${bestY}px`;
    }

    function onBoxEnter(e) {
      if (checked) return;
      if (dodgeCount < maxDodges) {
        dodgeCount += 1;
        api.sound.dodge();
        const aRect = arena.getBoundingClientRect();
        moveBoxAway(e.clientX - aRect.left, e.clientY - aRect.top);
      }
    }

    function renderOptions() {
      optionsWrap.innerHTML = '';
      optionList.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'shuffle-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          if (opt.ok) {
            api.complete();
          } else {
            api.fail('秘密の質問の回答が違います');
          }
        });
        optionsWrap.appendChild(btn);
      });
    }

    function shuffleArray(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      // 同じ順番のままにならないよう必ず少しずらす
      if (copy.every((v, idx) => v === arr[idx])) {
        copy.push(copy.shift());
      }
      return copy;
    }

    box.addEventListener('mouseenter', onBoxEnter);
    box.addEventListener('click', () => {
      if (checked) return;
      // まだ逃げる回数が残っていても、素早くクリックできたら許可する（気持ちよさ重視）
      checked = true;
      api.sound.pop();
      checkEl.textContent = '✓';
      checkEl.classList.add('checked');
      box.style.cursor = 'default';

      secretBox.classList.remove('hidden');
      secretBox.classList.add('pop-in');
      renderOptions();

      shuffleInterval = setInterval(() => {
        optionList = shuffleArray(optionList);
        renderOptions();
      }, 620);
    });

    return () => {
      clearInterval(shuffleInterval);
    };
  },
});
