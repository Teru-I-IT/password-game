/**
 * ステージ5（固定）: ★新パスワード設定（中盤・バグ予兆）
 * - 条件チェック（8文字以上・大文字・小文字・数字・記号）を満たし安全度「強」になるまで通過不可
 * - 「※普段使っている本物のパスワードは絶対に入れないでください」を明示
 * - コピペ・メモは攻略法として許容（禁止しない）
 * - 作成したパスワードはステージ10（最後のログイン）の記憶チェックで使用
 */
window.PasswordGame.Engine.registerStage({
  id: 'stage05_newpass',
  slot: 'newpass',
  order: 5,
  title: '新しいパスワードの設定',
  theme: 'theme-glitch-mild',
  timeLimit: 0, // じっくり設定させる（10問目の布石）
  imeCheck: true,

  mount(container, api) {
    const rules = [
      { id: 'len', label: '8文字以上', test: (v) => v.length >= 8 },
      { id: 'upper', label: '英大文字 (A-Z)', test: (v) => /[A-Z]/.test(v) },
      { id: 'lower', label: '英小文字 (a-z)', test: (v) => /[a-z]/.test(v) },
      { id: 'num', label: '数字 (0-9)', test: (v) => /[0-9]/.test(v) },
      { id: 'sym', label: '記号 (!@#$%等)', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
      { id: 'ascii', label: '半角のみ・空白なし', test: (v) => v.length > 0 && /^[\x21-\x7E]+$/.test(v) },
    ];

    container.innerHTML = `
      <div class="modern-card wide">
        <h2 class="card-title">新しいパスワードを作成してください</h2>
        <p class="sub-text">本人確認が完了しました。最後に使用する新しいパスワードを設定してください。<br><strong>※絶対に忘れないように覚えておいてください。</strong></p>

        <div class="warning-real-pass">
          ⚠️ <strong>注意：</strong>普段使っている本物のパスワードは<strong>絶対に入れないでください</strong>。<br>
          （入力内容はブラウザ内にのみ一時保持され、外部へ送信されません）
        </div>

        <form id="newpass-form" autocomplete="off">
          <div class="password-row">
            <input
              id="newpass-input"
              class="win-input mono"
              type="password"
              placeholder="新しいパスワードを入力..."
              autocomplete="new-password"
              style="padding-right: 44px;"
            />
            <button id="btn-toggle-eye" class="toggle-eye-btn" type="button" title="表示切替">👁️</button>
          </div>

          <div class="strength-meter-wrap">
            <div class="strength-header">
              <span>パスワードの安全度</span>
              <span id="strength-label" style="color:#64748b;">未入力</span>
            </div>
            <div class="strength-bar-bg">
              <div id="strength-fill" class="strength-bar-fill"></div>
            </div>
          </div>

          <ul id="rule-checklist" class="rule-checklist">
            ${rules.map((r) => `<li class="rule-item" data-rule="${r.id}"><span>○</span><span>${r.label}</span></li>`).join('')}
          </ul>

          <button id="btn-set-pass" class="win-btn" type="submit" disabled>
            このパスワードを設定して次へ
          </button>
        </form>
      </div>
    `;

    const form = container.querySelector('#newpass-form');
    const input = container.querySelector('#newpass-input');
    const eyeBtn = container.querySelector('#btn-toggle-eye');
    const strengthLabel = container.querySelector('#strength-label');
    const strengthFill = container.querySelector('#strength-fill');
    const submitBtn = container.querySelector('#btn-set-pass');
    const ruleEls = container.querySelectorAll('.rule-item');

    let isVisible = false;
    eyeBtn.addEventListener('click', () => {
      isVisible = !isVisible;
      input.type = isVisible ? 'text' : 'password';
      eyeBtn.textContent = isVisible ? '🙈' : '👁️';
      api.sound.click();
    });

    function evaluate() {
      const val = input.value;
      let passed = 0;

      rules.forEach((r, idx) => {
        const ok = r.test(val);
        if (ok) passed += 1;
        const el = ruleEls[idx];
        el.classList.toggle('ok', ok);
        el.firstElementChild.textContent = ok ? '✓' : '○';
      });

      const pct = Math.round((passed / rules.length) * 100);
      strengthFill.style.width = `${val.length === 0 ? 0 : pct}%`;

      if (val.length === 0) {
        strengthLabel.textContent = '未入力';
        strengthLabel.style.color = '#64748b';
        strengthFill.style.background = '#cbd5e1';
      } else if (passed < 3) {
        strengthLabel.textContent = '弱（危険）';
        strengthLabel.style.color = '#dc2626';
        strengthFill.style.background = '#ef4444';
      } else if (passed < rules.length) {
        strengthLabel.textContent = '中（あと少し）';
        strengthLabel.style.color = '#d97706';
        strengthFill.style.background = '#f59e0b';
      } else {
        strengthLabel.textContent = '強（合格！）';
        strengthLabel.style.color = '#16a34a';
        strengthFill.style.background = '#22c55e';
      }

      submitBtn.disabled = passed < rules.length;
    }

    input.addEventListener('input', () => {
      api.sound.type();
      evaluate();
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      const allOk = rules.every((r) => r.test(val));
      if (!allOk) return;

      api.state.newPassword = val;
      // 次のステージからバグが始まる予兆音
      api.sound.glitch();
      api.complete();
    });

    setTimeout(() => input.focus(), 60);

    return () => {};
  },
});
