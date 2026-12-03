/* TARGA SOLARE '66 — Illustrated 1966 Vintage Grand Prix Car & Slipstream Ribbon Renderer */
window.Targa = window.Targa || {};

window.Targa.CarRender = (function () {
  function drawSlipstreamRibbons(ctx, cars, time) {
    ctx.save();
    for (const car of cars) {
      if (!car.draftTarget || car.draftStrength < 0.14) continue;
      const lead = car.draftTarget;
      const alpha = Math.min(0.85, 0.25 + car.draftStrength * 0.65);

      for (const side of [-8, 8]) {
        const lx = lead.x - Math.cos(lead.angle) * 16 - Math.sin(lead.angle) * side;
        const ly = lead.y - Math.sin(lead.angle) * 16 + Math.cos(lead.angle) * side;
        const fx = car.x + Math.cos(car.angle) * 16 - Math.sin(car.angle) * (side * 0.7);
        const fy = car.y + Math.sin(car.angle) * 16 + Math.cos(car.angle) * (side * 0.7);
        const mx = (lx + fx) * 0.5 + Math.sin(time * 14 + side) * 4;
        const my = (ly + fy) * 0.5 + Math.cos(time * 14 + side) * 4;

        ctx.strokeStyle = `rgba(247, 241, 227, ${alpha})`;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -(time * 160);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(mx, my, fx, fy);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawCar(ctx, car) {
    ctx.save();
    ctx.translate(car.x, car.y);
    ctx.rotate(car.angle);

    // Subtle groove aura under player tires when locked into darkened rubber
    if (car.driver.isPlayer && car.grooveFactor > 0.32 && !car.offTrack) {
      ctx.save();
      ctx.strokeStyle = `rgba(214, 59, 47, ${Math.min(0.65, car.grooveFactor * 0.7)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ground drop shadow
    ctx.fillStyle = 'rgba(22, 20, 18, 0.30)';
    ctx.beginPath();
    ctx.ellipse(-2, 4.5, 19, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear wheels (wider vintage rubber)
    drawWheel(ctx, -11, -10, 9.5, 4.8, 0);
    drawWheel(ctx, -11, 10, 9.5, 4.8, 0);

    // Front wheels (turn visually with steering!)
    const fTurn = car.steerAngle * 0.38;
    drawWheel(ctx, 11, -9.5, 8.5, 4.2, fTurn);
    drawWheel(ctx, 11, 9.5, 8.5, 4.2, fTurn);

    // Twin chrome exhaust pipes
    ctx.fillStyle = '#CFC8B8';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-19, -4.5, 6, 2.5);
    ctx.strokeRect(-19, -4.5, 6, 2.5);
    ctx.fillRect(-19, 2, 6, 2.5);
    ctx.strokeRect(-19, 2, 6, 2.5);

    // 1966 Cigar/Barchetta sculpted chassis body
    ctx.fillStyle = car.driver.color;
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.bezierCurveTo(18, -7, 8, -9, -12, -8.5);
    ctx.quadraticCurveTo(-17, -7, -17, 0);
    ctx.quadraticCurveTo(-17, 7, -12, 8.5);
    ctx.bezierCurveTo(8, 9, 18, 7, 19, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Racing stripe down the bonnet
    ctx.fillStyle = car.driver.stripe || '#F6EFE2';
    ctx.fillRect(-14, -2.1, 31, 4.2);

    // White racing number roundel on nose
    ctx.fillStyle = '#F7F1E3';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(8.5, 0, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(8.5, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#1E1B18';
    ctx.font = 'bold 6.8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(car.driver.number, 0, 0.3);
    ctx.restore();

    // Open cockpit & driver helmet
    ctx.fillStyle = '#24211E';
    ctx.beginPath();
    ctx.ellipse(-3.5, 0, 5.5, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();

    // Perspex windscreen glint
    ctx.strokeStyle = '#E8F4F5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0.5, 0, 4.3, -0.9, 0.9);
    ctx.stroke();

    // Vintage helmet
    ctx.fillStyle = car.driver.helmet || '#F6EFE2';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-4.2, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle specular highlight along upper edge
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.35)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-10, -5.5);
    ctx.lineTo(12, -5.0);
    ctx.stroke();

    ctx.restore();

    // Compact rival number pill (clean, never overlaps or clutters packs)
    if (!car.driver.isPlayer) {
      ctx.save();
      ctx.font = '700 9.5px monospace';
      ctx.textAlign = 'center';
      const label = `#${car.driver.number}`;
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = 'rgba(246, 239, 226, 0.90)';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.4;
      ctx.fillRect(car.x - tw * 0.5, car.y - 26, tw, 13);
      ctx.strokeRect(car.x - tw * 0.5, car.y - 26, tw, 13);
      ctx.fillStyle = '#1E1B18';
      ctx.fillText(label, car.x, car.y - 16.5);
      ctx.restore();
    }
  }

  function drawWheel(ctx, x, y, len, wid, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = '#23211E';
    ctx.strokeStyle = '#12100E';
    ctx.lineWidth = 1;
    ctx.fillRect(-len * 0.5, -wid * 0.5, len, wid);
    ctx.strokeRect(-len * 0.5, -wid * 0.5, len, wid);
    ctx.restore();
  }

  return { drawCar, drawSlipstreamRibbons };
})();
