/**
 * ステージ10（固定）: ★最後のログイン（最終・静寂）
 * ステージ9のカオスから一転、シーンと静まり返った「普通の現代ログイン画面」へ戻る。
 * 妨害は一切なし。5問目で設定した新パスワードをそのまま入力させる（記憶チェック）。
 * 間違えた・忘れた場合は「また忘れた方はこちら」が出現 → ステージ1へ無限ループ。
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage10_final',
  slot: 'final',
  order: 10,
  title: '最後のログイン',
  theme: 'theme-silent',
  hideHud: true,
  timeLimit: 0,
  imeCheck: true,

  mount(container, api) {
    let wrongCount = 0;
    const expected = api.state.newPassword || 'Test1234!';

    container.innerHTML = `
      <div id="final-login-card" class="modern-card">
        <div class="user-avatar" aria-hidden="true"></div>
        <h2 class="card-title">User</h2>
        <p class="sub-text">パスワードの再設定が完了しました。<br>新しいパスワードを入力してログインしてください。</p>

        <form id="final-login-form" autocomplete="off">
          <div class="password-row">
            <input
              id="final-pw-input"
              class="win-input mono"
              type="password"
              placeholder="先ほど設定したパスワード"
              autocomplete="off"
              style="padding-right: 44px;"
            />
            <button id="final-eye-btn" class="toggle-eye-btn" type="button" title="表示切替">👁️</button>
          </div>

          <div id="final-error" class="inline-error-msg"></div>

          <div style="margin-top: 14px;">
            <button class="win-btn" type="submit">サインイン</button>
          </div>
        </form>

        <div id="forgot-again-wrap" class="hidden" style="text-align:center; margin-top: 18px;">
          <button id="btn-forgot-again" class="link-btn" type="button" style="color:#dc2626;">
            また忘れた方はこちら
          </button>
        </div>
      </div>
    `;

    const card = container.querySelector('#final-login-card');
    const form = container.querySelector('#final-login-form');
    const input = container.querySelector('#final-pw-input');
    const eyeBtn = container.querySelector('#final-eye-btn');
    const errEl = container.querySelector('#final-error');
    const forgotWrap = container.querySelector('#forgot-again-wrap');
    const forgotAgainBtn = container.querySelector('#btn-forgot-again');

    let isVisible = false;
    eyeBtn.addEventListener('click', () => {
      isVisible = !isVisible;
      input.type = isVisible ? 'text' : 'password';
      eyeBtn.textContent = isVisible ? '🙈' : '👁️';
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value === expected) {
        api.complete();
        return;
      }

      wrongCount += 1;
      api.state.totalMisses += 1;
      api.sound.error();

      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');

      if (wrongCount === 1) {
        errEl.textContent = 'パスワードが正しくありません。さっき自分で決めましたよね？';
      } else if (wrongCount === 2) {
        errEl.textContent = '違います。大文字・小文字・記号を思い出してください…';
      } else {
        errEl.textContent = '本当に忘れてしまいましたか？ 下のリンクからやり直せます。';
      }

      if (forgotWrap.classList.contains('hidden')) {
        setTimeout(() => {
          api.sound.pop();
          forgotWrap.classList.remove('hidden');
          forgotWrap.classList.add('pop-in');
        }, 280);
      }

      input.focus();
      input.select();
    });

    forgotAgainBtn.addEventListener('click', () => {
      api.loopBackToStage1();
    });

    setTimeout(() => input.focus(), 100);

    return () => {};
  },
});
