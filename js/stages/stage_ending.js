/**
 * ED: ログイン成功
 * 画面暗転 → Canvasの紙吹雪＆無駄に感動的な「おめでとうスライドショー」
 * → ついに再生される念願の猫動画 → ログイン証明書＆リトライ
 */
window.PasswordGame.Engine.registerStage({
  id: 'ending',
  slot: 'ending',
  order: 99,
  title: 'ログイン成功',
  theme: 'theme-ending',
  hideHud: true,
  timeLimit: 0,

  mount(container, api) {
    const SLIDES = [
      'あなたは、ただ動画を見たかっただけだった。',
      '逃げるチェックボックスを追いかけ、\n三色団子の罠を見抜き…',
      '豆粒のスマホを虫眼鏡で覗き、\n剥がれ落ちる伏せ字に抗い…',
      'ウイルスを駆除し、\n99%の壁を自力で引きちぎり…',
      'そして今、自分の記憶に打ち勝った。',
      '🎉 ログイン成功おめでとうございます！ 🎉',
    ];

    let slideIdx = 0;
    let slideTimer = null;
    let confettiRaf = null;
    let catRaf = null;

    container.innerHTML = `
      <canvas id="ending-confetti" class="ending-canvas"></canvas>
      <div id="ending-stage" class="ending-stage">
        <div id="ending-slideshow">
          <div id="ending-slide-text" class="ending-slide-text"></div>
          <p style="margin-top:26px; font-size:12px; color:#94a3b8;">（クリックで次へスキップ）</p>
        </div>

        <div id="ending-finale" class="hidden">
          <div class="ending-video-player">
            <canvas id="cat-video-canvas" width="520" height="230" style="display:block; width:100%; height:auto;"></canvas>
            <div style="background:#020617; padding:8px 14px; display:flex; justify-content:space-between; align-items:center; font-size:12px; color:#cbd5e1;">
              <span>▶ 再生中：<strong>【極秘】絶対に癒やされる猫の決定的瞬間.mp4</strong></span>
              <span style="color:#4ade80; font-family:monospace;">HD 60fps</span>
            </div>
          </div>

          <div class="cert-card pop-in">
            <div style="font-size:12px; font-weight:800; color:#0067c0; letter-spacing:0.12em;">OFFICIAL CERTIFICATE</div>
            <h2 style="margin:4px 0 6px; font-size:22px;">🏆 ログイン証明書</h2>
            <p style="margin:0; font-size:13px; color:#64748b;">あなたは理不尽な再設定を乗り越え、ついに動画へ辿り着きました。</p>

            <div class="cert-stats">
              <div class="cert-stat-box">
                <div class="cert-stat-label">クリアタイム</div>
                <div id="stat-time" class="cert-stat-val">--</div>
              </div>
              <div class="cert-stat-box">
                <div class="cert-stat-label">累計ミス</div>
                <div id="stat-miss" class="cert-stat-val">0</div>
              </div>
              <div class="cert-stat-box">
                <div class="cert-stat-label">ロック回数</div>
                <div id="stat-lock" class="cert-stat-val">0</div>
              </div>
              <div class="cert-stat-box">
                <div class="cert-stat-label">記憶喪失ループ</div>
                <div id="stat-loop" class="cert-stat-val">0</div>
              </div>
            </div>

            <div class="cert-actions">
              <button id="btn-copy-result" class="win-btn secondary" type="button" style="width:auto; padding:11px 18px;">
                📋 結果をコピー
              </button>
              <button id="btn-play-again" class="win-btn" type="button" style="width:auto; padding:11px 22px;">
                🔄 もう一度パスワードを忘れる
              </button>
            </div>
            <div id="copy-feedback" style="font-size:12px; color:#16a34a; font-weight:700; min-height:18px; margin-top:8px;"></div>
          </div>
        </div>
      </div>
    `;

    const confettiCanvas = container.querySelector('#ending-confetti');
    const cCtx = confettiCanvas.getContext('2d');
    const slideshowWrap = container.querySelector('#ending-slideshow');
    const slideTextEl = container.querySelector('#ending-slide-text');
    const finaleWrap = container.querySelector('#ending-finale');

    // --- Canvas 紙吹雪 ---
    const colors = ['#f43f5e', '#facc15', '#38bdf8', '#4ade80', '#c084fc', '#fb923c', '#ffffff'];
    let particles = [];

    function resizeConfetti() {
      confettiCanvas.width = window.innerWidth;
      confettiCanvas.height = window.innerHeight;
    }
    resizeConfetti();

    for (let i = 0; i < 130; i++) {
      particles.push({
        x: Math.random() * confettiCanvas.width,
        y: Math.random() * confettiCanvas.height - confettiCanvas.height,
        w: 6 + Math.random() * 8,
        h: 10 + Math.random() * 10,
        vy: 1.8 + Math.random() * 3.2,
        vx: (Math.random() - 0.5) * 1.8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        color: colors[i % colors.length],
      });
    }

    function tickConfetti() {
      cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      particles.forEach((p) => {
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y * 0.02) * 0.6;
        p.rot += p.vrot;
        if (p.y > confettiCanvas.height + 20) {
          p.y = -20;
          p.x = Math.random() * confettiCanvas.width;
        }
        cCtx.save();
        cCtx.translate(p.x, p.y);
        cCtx.rotate(p.rot);
        cCtx.fillStyle = p.color;
        cCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cCtx.restore();
      });
      confettiRaf = requestAnimationFrame(tickConfetti);
    }
    confettiRaf = requestAnimationFrame(tickConfetti);
    api.sound.fanfare();

    // --- 念願の「癒やしの猫動画」アニメーション ---
    function startCatVideo() {
      const catCanvas = container.querySelector('#cat-video-canvas');
      const ctx = catCanvas.getContext('2d');
      const hearts = Array.from({ length: 12 }, (_, i) => ({
        x: 50 + (i * 38) % 440,
        y: 230 + Math.random() * 120,
        speed: 0.7 + Math.random() * 0.9,
        size: 14 + Math.random() * 10,
      }));

      function drawCat(now) {
        const t = now / 1000;
        const w = catCanvas.width;
        const h = catCanvas.height;

        // 温かい背景グラデーション
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#fef3c7');
        grad.addColorStop(0.5, '#fecdd3');
        grad.addColorStop(1, '#ddd6fe');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // ふわふわ浮かぶハート
        hearts.forEach((ht) => {
          ht.y -= ht.speed;
          if (ht.y < -20) {
            ht.y = h + 20;
            ht.x = 30 + Math.random() * (w - 60);
          }
          ctx.font = `${ht.size}px sans-serif`;
          ctx.fillText('💖', ht.x + Math.sin(t * 2 + ht.x) * 8, ht.y);
        });

        // ぴょこぴょこ跳ねる猫
        const bounceY = Math.abs(Math.sin(t * 4.5)) * -14;
        const tilt = Math.sin(t * 3.2) * 0.06;

        ctx.save();
        ctx.translate(w / 2, h / 2 + 16 + bounceY);
        ctx.rotate(tilt);

        // 耳
        ctx.fillStyle = '#fff7ed';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-54, -26); ctx.lineTo(-40, -78); ctx.lineTo(-10, -48); ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(54, -26); ctx.lineTo(40, -78); ctx.lineTo(10, -48); ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 顔
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // ニコニコ目（まばたき）
        const blink = Math.sin(t * 1.9) > 0.94;
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        if (blink) {
          ctx.beginPath();
          ctx.moveTo(-30, -6); ctx.lineTo(-14, -6);
          ctx.moveTo(14, -6); ctx.lineTo(30, -6);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(-22, -4, 9, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(22, -4, 9, Math.PI, 0);
          ctx.stroke();
        }

        // ほっぺ
        ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
        ctx.beginPath(); ctx.ellipse(-38, 8, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(38, 8, 10, 6, 0, 0, Math.PI * 2); ctx.fill();

        // 口 (:3)
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-12, 12);
        ctx.quadraticCurveTo(-6, 20, 0, 12);
        ctx.quadraticCurveTo(6, 20, 12, 12);
        ctx.stroke();

        // 振る前足
        const wave = Math.sin(t * 9) * 12;
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.ellipse(66, 24 + wave, 15, 11, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();

        // テロップ
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(10, h - 34, w - 20, 24);
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 13px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('「ログインお疲れさまニャ〜！これでやっと見られたニャ！」', w / 2, h - 17);

        catRaf = requestAnimationFrame(drawCat);
      }

      catRaf = requestAnimationFrame(drawCat);
    }

    function showFinale() {
      clearTimeout(slideTimer);
      slideshowWrap.classList.add('hidden');
      finaleWrap.classList.remove('hidden');

      const elapsedSec = Math.max(
        1,
        Math.round(((api.state.clearedAt || performance.now()) - (api.state.startedAt || performance.now())) / 1000)
      );
      const mins = Math.floor(elapsedSec / 60);
      const secs = elapsedSec % 60;
      const timeStr = `${mins}:${String(secs).padStart(2, '0')}`;

      container.querySelector('#stat-time').textContent = timeStr;
      container.querySelector('#stat-miss').textContent = `${api.state.totalMisses}回`;
      container.querySelector('#stat-lock').textContent = `${api.state.lockCount}回`;
      container.querySelector('#stat-loop').textContent = `${api.state.loopCount}回`;

      const copyBtn = container.querySelector('#btn-copy-result');
      const copyFeedback = container.querySelector('#copy-feedback');
      copyBtn.addEventListener('click', () => {
        const text = `【ログイン成功】『パスワードを忘れただけなのに』をクリアしました！\n⏱ タイム: ${timeStr} / ミス: ${api.state.totalMisses}回 / ロック: ${api.state.lockCount}回 / 記憶喪失ループ: ${api.state.loopCount}回\n#パスワードを忘れただけなのに`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => {
            copyFeedback.textContent = '✓ ログイン証明書テキストをクリップボードにコピーしました！';
            api.sound.pop();
          }).catch(() => {
            copyFeedback.textContent = text;
          });
        } else {
          copyFeedback.textContent = text;
        }
      });

      container.querySelector('#btn-play-again').addEventListener('click', () => {
        api.sound.click();
        api.restartAll();
      });

      startCatVideo();
    }

    function renderSlide() {
      if (slideIdx >= SLIDES.length) {
        showFinale();
        return;
      }
      slideTextEl.innerHTML = SLIDES[slideIdx].replace(/\n/g, '<br>');
      slideTextEl.style.animation = 'none';
      void slideTextEl.offsetWidth;
      slideTextEl.style.animation = 'fadeSlideUp 0.7s ease';
      slideIdx += 1;
      slideTimer = setTimeout(renderSlide, 2200);
    }

    slideshowWrap.addEventListener('click', () => {
      clearTimeout(slideTimer);
      renderSlide();
    });

    renderSlide();
    window.addEventListener('resize', resizeConfetti);

    return () => {
      clearTimeout(slideTimer);
      cancelAnimationFrame(confettiRaf);
      cancelAnimationFrame(catRaf);
      window.removeEventListener('resize', resizeConfetti);
    };
  },
});
