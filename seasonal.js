// ==========================================================
// MARS Agency - Seasonal New Year 2027 Background Fireworks
// ==========================================================

(function () {
    const SEASON_START = new Date('2026-12-20T00:00:00+07:00');
    const NEW_YEAR_TARGET = new Date('2027-01-01T00:00:00+07:00');
    const SEASON_END = new Date('2027-01-07T23:59:59+07:00');

    const now = new Date();
    if (now < SEASON_START || now > SEASON_END) return;

    let countdownInterval = null;
    let canvas = null;
    let ctx = null;
    let stars = [];
    let rockets = [];
    let sparks = [];
    let animationId = null;
    let lastLaunchAt = 0;

    const palette = [
        '253, 224, 71',   // ทองสว่าง
        '251, 191, 36',   // อำพัน
        '125, 211, 252',  // ฟ้าอวกาศ
        '248, 113, 113',  // แดงปะการังอ่อน
        '192, 132, 252',  // ม่วงอ่อน
        '248, 250, 252'   // ขาวนวล
    ];

    function syncBodyClass() {
        if (!document.body) return;
        document.body.classList.add('season-newyear');
        document.body.classList.remove('season-effects-off');
    }

    function updateCountdown() {
        const el = document.getElementById('seasonalCountdown');
        if (!el) return;

        const diff = NEW_YEAR_TARGET.getTime() - Date.now();
        if (diff <= 0) {
            el.textContent = '🎉 สวัสดีปีใหม่ 2027';
            if (countdownInterval) {
                clearInterval(countdownInterval);
                countdownInterval = null;
            }
            return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const mins = Math.floor((diff / (1000 * 60)) % 60);
        const secs = Math.floor((diff / 1000) % 60);
        const pad = (n) => String(n).padStart(2, '0');
        el.textContent = `เหลือ ${days} วัน ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
    }

    function createStars() {
        const width = window.innerWidth || 360;
        const height = window.innerHeight || 640;
        const count = width <= 768 ? 22 : 38;

        stars = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: Math.random() * 1.8 + 0.8,
            vy: Math.random() * 0.25 + 0.08,
            rgb: palette[Math.floor(Math.random() * palette.length)],
            alpha: Math.random() * 0.4 + 0.2,
            twinkle: (Math.random() * 0.015 + 0.005) * (Math.random() > 0.5 ? 1 : -1)
        }));
    }

    function resizeCanvas() {
        if (!canvas) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = window.innerWidth || 360;
        const height = window.innerHeight || 640;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        createStars();
    }

    function spawnFirework(forceX, forceY) {
        const width = window.innerWidth || 360;
        const height = window.innerHeight || 640;
        const x = typeof forceX === 'number' ? forceX : width * (0.15 + Math.random() * 0.7);
        const targetY = typeof forceY === 'number' ? forceY : height * (0.16 + Math.random() * 0.34);
        const rgb = palette[Math.floor(Math.random() * palette.length)];

        rockets.push({
            x,
            y: height + 10,
            targetY,
            vy: -(4.2 + Math.random() * 1.8),
            rgb,
            trail: []
        });
    }

    function explodeFirework(x, y, rgb) {
        const width = window.innerWidth || 360;
        const count = width <= 768 ? 22 : 34;

        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
            const speed = 1.2 + Math.random() * 3.1;
            const sparkRgb = Math.random() > 0.25 ? rgb : palette[Math.floor(Math.random() * palette.length)];

            sparks.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                gravity: 0.045,
                drag: 0.985,
                alpha: 0.85,
                decay: 0.012 + Math.random() * 0.01,
                r: Math.random() * 1.8 + 1,
                rgb: sparkRgb
            });
        }
    }

    function draw(timestamp) {
        if (!ctx || !canvas || document.hidden) {
            animationId = null;
            return;
        }

        const width = window.innerWidth || 360;
        const height = window.innerHeight || 640;
        ctx.clearRect(0, 0, width, height);

        // 1. ประกายดาวพื้นหลังแบบนุ่มๆ
        for (const s of stars) {
            s.y += s.vy;
            s.alpha += s.twinkle;
            if (s.alpha >= 0.65 || s.alpha <= 0.15) {
                s.twinkle *= -1;
            }
            if (s.y > height + 8) {
                s.y = -8;
                s.x = Math.random() * width;
            }

            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${s.rgb}, ${s.alpha.toFixed(2)})`;
            ctx.fill();
        }

        // 2. ปล่อยพลุเป็นจังหวะ (ไม่ถี่เกินไปเพื่อไม่ให้รก)
        const interval = width <= 768 ? 2400 : 1750;
        if (!lastLaunchAt || timestamp - lastLaunchAt >= interval) {
            lastLaunchAt = timestamp;
            if (rockets.length < 3) {
                spawnFirework();
            }
        }

        // 3. จรวดพลุที่พุ่งขึ้น
        for (let i = rockets.length - 1; i >= 0; i--) {
            const r = rockets[i];
            r.trail.push({ x: r.x, y: r.y });
            if (r.trail.length > 6) r.trail.shift();

            r.y += r.vy;
            r.vy *= 0.985;

            for (let t = 0; t < r.trail.length; t++) {
                const pt = r.trail[t];
                const a = ((t + 1) / r.trail.length) * 0.35;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${r.rgb}, ${a.toFixed(2)})`;
                ctx.fill();
            }

            if (r.y <= r.targetY || r.vy >= -0.8) {
                explodeFirework(r.x, r.y, r.rgb);
                rockets.splice(i, 1);
            }
        }

        // 4. ละอองพลุที่กระจายตัว
        for (let i = sparks.length - 1; i >= 0; i--) {
            const p = sparks[i];
            p.vx *= p.drag;
            p.vy = p.vy * p.drag + p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.alpha -= p.decay;

            if (p.alpha <= 0.02) {
                sparks.splice(i, 1);
                continue;
            }

            ctx.save();
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${p.rgb}, ${Math.max(0, p.alpha).toFixed(2)})`;
            ctx.shadowColor = `rgba(${p.rgb}, 0.55)`;
            ctx.shadowBlur = 6;
            ctx.fill();
            ctx.restore();
        }

        animationId = window.requestAnimationFrame(draw);
    }

    function startCanvas() {
        if (!document.body) return;
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'seasonal-canvas';
            canvas.style.cssText =
                'position:fixed;inset:0;width:100vw;height:100vh;display:block;pointer-events:none;z-index:0;';
            document.body.prepend(canvas);
            ctx = canvas.getContext('2d');
            resizeCanvas();
            window.addEventListener('resize', resizeCanvas);
            // ยิงพลุเปิดฉากเบาๆ 1 ลูก
            spawnFirework((window.innerWidth || 360) * 0.5, (window.innerHeight || 640) * 0.25);
        }
        if (!animationId && !document.hidden) {
            animationId = window.requestAnimationFrame(draw);
        }
    }

    function stopCanvas() {
        if (animationId) {
            window.cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    function createSeasonalBanner() {
        const mainContent = document.querySelector('.main-content');
        if (!mainContent || document.getElementById('seasonalBanner')) return;

        const banner = document.createElement('div');
        banner.id = 'seasonalBanner';
        banner.className = 'seasonal-banner';
        banner.innerHTML = `
            <div class="seasonal-banner-text">
                <span>✨ <strong>Happy New Year 2027</strong> ขอให้วีเจสังกัด MARS ปังตลอดปีใหม่นี้!</span>
            </div>
            <div class="seasonal-banner-actions" style="display:flex; align-items:center; gap:6px;">
                <span id="seasonalCountdown" class="seasonal-countdown">กำลังคำนวณ...</span>
            </div>
        `;

        const noticeContainer = document.getElementById('noticeBannerContainer');
        if (noticeContainer && noticeContainer.nextSibling) {
            mainContent.insertBefore(banner, noticeContainer.nextSibling);
        } else {
            mainContent.prepend(banner);
        }

        updateCountdown();
        if (!countdownInterval) {
            countdownInterval = window.setInterval(updateCountdown, 1000);
        }
    }

    function initSeasonal() {
        syncBodyClass();
        createSeasonalBanner();
        startCanvas();
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopCanvas();
        } else {
            startCanvas();
        }
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initSeasonal);
    } else {
        initSeasonal();
    }
})();