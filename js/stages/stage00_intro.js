/**
 * ステージ0: 導入「いつもの画面」
 * 1. つい押したくなる動画サムネの再生ボタンをクリック
 * 2. 「閲覧権限がありません。ログインしてください」と弾かれログイン画面へ
 * 3. パスワード入力欄だけ表示 → 何を打っても左右振動で弾かれる
 * 4. 弾かれた直後、下からポコッと「パスワードを忘れた方はこちら」が出現 → クリックで本編開始
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage00_intro',
  slot: 'intro',
  order: 0,
  title: 'いつもの画面',
  theme: 'theme-modern',
  hideHud: true,

  mount(container, api) {
    let phase = 'video'; // 'video' | 'login'
    let attempts = 0;

    function renderVideo() {
      container.innerHTML = `
        <div class="video-stage-wrap">
          <div id="intro-video-card" class="video-thumb-card" role="button" tabindex="0" aria-label="動画を再生">
            <div class="video-thumb-visual">
              <span class="video-badge-hot">🔥 話題急上昇</span>
              <svg viewBox="0 0 420 260" width="380" height="230" aria-hidden="true" style="position:absolute;opacity:0.92;">
                <!-- ゆるかわ癒やし猫イラスト -->
                <circle cx="210" cy="145" r="78" fill="#fff7ed" stroke="#475569" stroke-width="5"/>
                <polygon points="145,105 162,46 196,86" fill="#fff7ed" stroke="#475569" stroke-width="5" stroke-linejoin="round"/>
                <polygon points="275,105 258,46 224,86" fill="#fff7ed" stroke="#475569" stroke-width="5" stroke-linejoin="round"/>
                <polygon points="156,95 165,62 186,86" fill="#fda4af"/>
                <polygon points="264,95 255,62 234,86" fill="#fda4af"/>
                <!-- ぶち模様 -->
                <path d="M185 72 Q210 102 235 72" fill="#fb923c" opacity="0.85"/>
                <!-- くりくり目 -->
                <circle cx="182" cy="140" r="10" fill="#1e293b"/>
                <circle cx="238" cy="140" r="10" fill="#1e293b"/>
                <circle cx="179" cy="136" r="3.5" fill="#fff"/>
                <circle cx="235" cy="136" r="3.5" fill="#fff"/>
                <!-- 鼻と口 -->
                <polygon points="205,154 215,154 210,160" fill="#fb7185"/>
                <path d="M196 166 Q203 174 210 164 Q217 174 224 166" fill="none" stroke="#334155" stroke-width="4" stroke-linecap="round"/>
                <!-- ヒゲ -->
                <line x1="120" y1="146" x2="156" y2="150" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="122" y1="162" x2="156" y2="160" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="300" y1="146" x2="264" y2="150" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>
                <line x1="298" y1="162" x2="264" y2="160" stroke="#475569" stroke-width="3.5" stroke-linecap="round"/>
                <!-- キラキラ -->
                <text x="66" y="88" font-size="28">✨</text>
                <text x="322" y="96" font-size="26">🐾</text>
              </svg>
              <div class="video-play-btn">
                <div class="video-play-triangle"></div>
              </div>
              <span class="video-badge-duration">0:42</span>
            </div>
            <div class="video-meta-bar">
              <div>
                <div class="video-filename">【極秘】絶対に癒やされる猫の決定的瞬間.mp4</div>
                <div class="video-submeta">共有ファイル • クリックして今すぐ再生</div>
              </div>
              <span style="font-size:22px;">▶</span>
            </div>
          </div>
        </div>
      `;

      const card = container.querySelector('#intro-video-card');
      const openLogin = () => {
        if (phase !== 'video') return;
        phase = 'login';
        api.sound.error();
        renderLogin();
      };
      card.addEventListener('click', openLogin);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') openLogin();
      });
    }

    function renderLogin() {
      container.innerHTML = `
        <div id="intro-login-card" class="modern-card">
          <div class="access-denied-banner">
            <span>🔒</span>
            <span>閲覧権限がありません。ログインしてください。</span>
          </div>
          <div class="user-avatar" aria-hidden="true"></div>
          <h2 class="card-title">User</h2>
          <p class="sub-text">この動画を再生するにはアカウントのパスワードを入力してください。</p>
          <form id="intro-login-form" autocomplete="off">
            <input
              id="intro-pw-input"
              class="win-input"
              type="password"
              placeholder="パスワードを入力"
              autocomplete="off"
              autofocus
            />
            <div id="intro-error" class="inline-error-msg"></div>
            <div style="margin-top: 14px;">
              <button class="win-btn" type="submit">サインイン</button>
            </div>
          </form>
          <div id="forgot-wrap" class="hidden" style="text-align:center; margin-top: 16px;">
            <button id="btn-forgot" class="link-btn" type="button">パスワードを忘れた方はこちら</button>
          </div>
        </div>
      `;

      const card = container.querySelector('#intro-login-card');
      const form = container.querySelector('#intro-login-form');
      const input = container.querySelector('#intro-pw-input');
      const errEl = container.querySelector('#intro-error');
      const forgotWrap = container.querySelector('#forgot-wrap');
      const forgotBtn = container.querySelector('#btn-forgot');

      setTimeout(() => input.focus(), 60);

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        attempts += 1;
        api.sound.error();

        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');

        if (!input.value.trim()) {
          errEl.textContent = 'パスワードを入力してください（多分思い出せません）。';
        } else if (attempts === 1) {
          errEl.textContent = 'パスワードが正しくありません。やり直してください。';
        } else {
          errEl.textContent = 'やっぱり違います。思い出すのは諦めましょう。';
        }
        input.value = '';
        input.focus();

        if (forgotWrap.classList.contains('hidden')) {
          setTimeout(() => {
            api.sound.pop();
            forgotWrap.classList.remove('hidden');
            forgotWrap.classList.add('pop-in');
          }, 260);
        }
      });

      forgotBtn.addEventListener('click', () => {
        api.sound.click();
        api.complete();
      });
    }

    renderVideo();
    return () => {};
  },
});
