/* TARGA SOLARE '66 — Particles, Tire Smoke, Exhaust Flames & Inline World Telemetry Callouts */
window.Targa = window.Targa || {};

window.Targa.FX = (function () {
  function create() {
    const particles = [];
    const callouts = [];

    function addSmoke(x, y, vx, vy, color) {
      particles.push({
        type: 'smoke',
        x, y,
        vx: vx + (Math.random() - 0.5) * 16,
        vy: vy + (Math.random() - 0.5) * 16,
        r: 4 + Math.random() * 4,
        life: 0.55 + Math.random() * 0.25,
        maxLife: 0.8,
        color: color || '#EFE8DA'
      });
    }

    function addDust(x, y, color) {
      particles.push({
        type: 'dust',
        x, y,
        vx: (Math.random() - 0.5) * 28,
        vy: (Math.random() - 0.5) * 28,
        r: 4.5 + Math.random() * 4,
        life: 0.48,
        maxLife: 0.48,
        color: color || '#D7A34A'
      });
    }

    function addFlame(x, y, vx, vy) {
      particles.push({
        type: 'flame',
        x, y,
        vx: vx + (Math.random() - 0.5) * 20,
        vy: vy + (Math.random() - 0.5) * 20,
        r: 4.2 + Math.random() * 2.5,
        life: 0.16,
        maxLife: 0.16,
        color: Math.random() > 0.4 ? '#F29F38' : '#D63B2F'
      });
    }

    function addSparks(x, y) {
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 90;
        particles.push({
          type: 'spark',
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 2.2,
          life: 0.24,
          maxLife: 0.24,
          color: '#F7D36A'
        });
      }
    }

    function addCallout(x, y, text, accentColor, scale = 1.0) {
      // Keep at most 2 crisp, non-overlapping callouts on screen at once
      while (callouts.length >= 2) callouts.shift();
      const offsetY = callouts.length > 0 ? -28 : 0;
      callouts.push({
        x, y: y + offsetY, text,
        accent: accentColor || '#D63B2F',
        scale,
        life: 1.45,
        maxLife: 1.45
      });
    }

    function update(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.type === 'smoke' || p.type === 'dust') {
          p.r += dt * 13;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }
      for (let i = callouts.length - 1; i >= 0; i--) {
        const c = callouts[i];
        c.life -= dt;
        c.y -= dt * 22;
        if (c.life <= 0) callouts.splice(i, 1);
      }
    }

    function drawParticles(ctx) {
      ctx.save();
      for (const p of particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = p.type === 'flame' ? alpha : alpha * 0.65;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawCallouts(ctx) {
      ctx.save();
      for (const c of callouts) {
        const t = c.life / c.maxLife;
        const alpha = t < 0.22 ? t / 0.22 : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(c.x, c.y);
        ctx.scale(c.scale, c.scale);
        ctx.font = '900 12px Georgia, serif';
        const tw = ctx.measureText(c.text).width + 18;
        const th = 22;
        // Offset ink shadow
        ctx.fillStyle = '#1E1B18';
        ctx.fillRect(-tw * 0.5 + 3, -th * 0.5 + 3, tw, th);
        // Cream editorial tag
        ctx.fillStyle = '#F6EFE2';
        ctx.strokeStyle = '#1E1B18';
        ctx.lineWidth = 2;
        ctx.fillRect(-tw * 0.5, -th * 0.5, tw, th);
        ctx.strokeRect(-tw * 0.5, -th * 0.5, tw, th);
        // Left accent bar
        ctx.fillStyle = c.accent;
        ctx.fillRect(-tw * 0.5, -th * 0.5, 5, th);
        ctx.fillStyle = '#1E1B18';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(c.text, 2, 0.5);
        ctx.restore();
      }
      ctx.restore();
    }

    return { addSmoke, addDust, addFlame, addSparks, addCallout, update, drawParticles, drawCallouts };
  }

  return { create };
})();
