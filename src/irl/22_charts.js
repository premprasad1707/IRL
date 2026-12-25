/* ===================== IRL CHARTS: dependency-free SVG charts with hover + title tooltips ===================== */
const CH = IRL.chart = (() => {
  const api = {};
  const esc = U.esc, raw = U.raw;
  api.PAL = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#EC4899', '#84CC16', '#F97316', '#64748B', '#14B8A6', '#A855F7'];
  const tick = (n) => (Math.abs(n) >= 10000000 ? (n / 10000000).toFixed(1).replace(/\.0$/, '') + 'Cr' : Math.abs(n) >= 100000 ? (n / 100000).toFixed(1).replace(/\.0$/, '') + 'L' : Math.abs(n) >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(n * 100) / 100));
  const niceMax = (v) => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
  const wrap = (title, inner) => raw(`<div class="chart" role="img" aria-label="${esc(title)}">${inner}</div>`);
  const short = (s, n = 10) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

  /* column chart */
  api.bar = ({ data, color = 'var(--accent)', colors = null, height = 220, format = (v) => U.num(v), title = 'Bar chart', max = null }) => {
    const rows = data.filter((d) => d && d.value !== undefined); if (!rows.length) return wrap(title, '<div class="muted small">No data for this selection.</div>');
    const W = 640, H = height, padL = 46, padB = rows.length > 8 ? 60 : 42, padT = 12, padR = 8, n = rows.length;
    const mx = max || niceMax(Math.max(...rows.map((d) => d.value))); const iw = (W - padL - padR) / n; const bw = Math.min(46, iw * .62);
    const y = (v) => padT + (H - padT - padB) * (1 - v / mx); let s = `<svg viewBox="0 0 ${W} ${H}">`;
    for (let i = 0; i <= 4; i++) { const v = mx * i / 4; s += `<line class="gridline" x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${padL - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(tick(v))}</text>`; }
    rows.forEach((d, i) => { const cx = padL + iw * i + iw / 2; const c = colors ? colors(i, d) : color; const h = Math.max(0, H - padB - y(d.value));
      s += `<g class="bar"><title>${esc(d.label)}: ${esc(format(d.value))}</title><rect x="${(cx - bw / 2).toFixed(1)}" y="${y(d.value).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${c}"/><text x="${cx.toFixed(1)}" y="${H - padB + 16}" text-anchor="middle">${esc(short(d.label, 9))}</text></g>`; });
    return wrap(title, raw(s + '</svg>'));
  };
  /* horizontal bars (rankings) */
  api.hbar = ({ data, color = 'var(--accent)', format = (v) => U.num(v), title = 'Ranking', max = null }) => {
    const rows = data.filter(Boolean); if (!rows.length) return wrap(title, '<div class="muted small">No data for this selection.</div>');
    const mx = max || Math.max(1, ...rows.map((d) => d.value)); const w = 560, rh = 34, H = rows.length * rh + 8;
    let s = `<svg viewBox="0 0 ${w} ${H}">`;
    rows.forEach((d, i) => { const y = i * rh + 6; const bw = 250 * d.value / mx; s += `<g class="bar"><title>${esc(d.label)}: ${esc(format(d.value))}</title><text x="0" y="${y + 13}">${esc(short(d.label, 20))}</text><rect x="200" y="${y}" width="${bw.toFixed(1)}" height="18" rx="5" fill="${d.color || color}"/><text x="${(206 + bw).toFixed(1)}" y="${y + 13}" text-anchor="start" style="fill:var(--text)">${esc(format(d.value))}</text></g>`; });
    return wrap(title, raw(s + '</svg>'));
  };
  /* line / area chart */
  api.line = ({ series, labels, height = 240, format = (v) => U.num(v), title = 'Trend', area = true, max = null, colors = null }) => {
    const all = series.flatMap((s) => s.values).filter((v) => v !== undefined && v !== null); if (!all.length) return wrap(title, '<div class="muted small">No data for this selection.</div>');
    const W = 640, H = height, padL = 46, padB = 44, padT = 12, padR = 10, n = labels.length; const mx = max || niceMax(Math.max(...all));
    const x = (i) => padL + (n > 1 ? (W - padL - padR) * i / (n - 1) : 0), y = (v) => padT + (H - padT - padB) * (1 - v / mx);
    let s = `<svg viewBox="0 0 ${W} ${H}">`;
    for (let i = 0; i <= 4; i++) { const v = mx * i / 4; s += `<line class="gridline" x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text x="${padL - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(tick(v))}</text>`; }
    const fmtLabel = (l) => (/^\d{4}-\d{2}-\d{2}$/.test(String(l)) ? new Date(l + 'T12:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : short(l, 9));
    const step = Math.max(1, Math.ceil(n / 7)); labels.forEach((l, i) => { if (i === 0 || i === n - 1 || (i % step === 0 && (n - 1 - i) >= Math.max(1, Math.ceil(step * 0.65)))) s += `<text x="${x(i).toFixed(1)}" y="${H - padB + 16}" text-anchor="middle">${esc(fmtLabel(l))}</text>`; });
    series.forEach((se, si) => { const c = colors ? colors(si, se) : (se.color || api.PAL[si % api.PAL.length]); const pts = se.values.map((v, i) => [x(i), y(v || 0)]);
      const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if (area && pts.length > 1) s += `<path d="${path} L${pts[pts.length - 1][0].toFixed(1)} ${(H - padB).toFixed(1)} L${pts[0][0].toFixed(1)} ${(H - padB).toFixed(1)} Z" fill="${c}" opacity=".13"/>`;
      s += `<path d="${path}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
      pts.forEach((p, i) => { s += `<g class="bar"><title>${esc(se.name)} — ${esc(labels[i])}: ${esc(format(se.values[i]))}</title><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" fill="${c}" stroke="var(--modal-bg)" stroke-width="1.5"/></g>`; }); });
    return wrap(title, raw(s + '</svg>'));
  };
  /* donut */
  api.donut = ({ data, size = 180, thickness = 22, title = 'Share', center = null, format = (v) => U.num(v) }) => {
    const rows = data.filter((d) => d && d.value > 0); const total = rows.reduce((s, d) => s + d.value, 0);
    if (!total) return raw(`<div class="empty" style="padding:1rem">${IRL.icon('pie-chart', 28).__raw}<p class="small">No data yet</p></div>`);
    const r = (size - thickness) / 2, C = 2 * Math.PI * r, cx = size / 2; let off = 0, s = `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(title)}"><circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="var(--line)" stroke-width="${thickness}"/>`;
    rows.forEach((d, i) => { const len = C * d.value / total; const c = d.color || api.PAL[i % api.PAL.length];
      s += `<g class="bar"><title>${esc(d.label)}: ${esc(format(d.value))} (${U.pct(d.value, total)})</title><circle cx="${cx}" cy="${cx}" r="${r}" fill="none" stroke="${c}" stroke-width="${thickness}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 ${cx} ${cx})" stroke-linecap="butt"/></g>`; off += len; });
    const c = center || { value: U.num(total), label: 'total' };
    s += `<text x="${cx}" y="${cx - 2}" text-anchor="middle" style="fill:var(--text);font-size:${size * .12}px;font-weight:800">${esc(c.value)}</text><text x="${cx}" y="${cx + size * .1}" text-anchor="middle">${esc(c.label)}</text></svg>`;
    return raw(`<div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap">${s}${api.legend(rows.map((d, i) => ({ label: `${d.label} (${U.pct(d.value, total)})`, color: d.color || api.PAL[i % api.PAL.length] })))}</div>`);
  };
  /* funnel */
  api.funnel = ({ data, title = 'Funnel', format = (v) => U.num(v) }) => {
    const rows = data.filter((d) => d && d.value > 0); if (!rows.length) return wrap(title, '<div class="muted small">No data for this selection.</div>');
    const W = 560, H = rows.length * 54 + 10, max = Math.max(...rows.map((d) => d.value)); let s = `<svg viewBox="0 0 ${W} ${H}">`; let prevW = 360 * rows[0].value / max;
    rows.forEach((d, i) => { const w = 360 * d.value / max; const y = i * 54 + 5; const nextW = i < rows.length - 1 ? 360 * rows[i + 1].value / max : w * .82; const c = d.color || api.PAL[i % api.PAL.length];
      s += `<g class="bar"><title>${esc(d.label)}: ${esc(format(d.value))}</title><polygon points="${280 - prevW / 2},${y} ${280 + prevW / 2},${y} ${280 + nextW / 2},${y + 44} ${280 - nextW / 2},${y + 44}" fill="${c}"/><text x="280" y="${y + 28}" text-anchor="middle" style="fill:#fff;font-weight:700">${esc(short(d.label, 18))} · ${esc(format(d.value))}</text></g>`; prevW = w; });
    return wrap(title, raw(s + '</svg>'));
  };
  api.legend = (items) => raw(`<div class="legend">${items.map((i) => `<span><i style="background:${i.color}"></i>${esc(i.label)}</span>`).join('')}</div>`);
  api.spark = (values, color = 'var(--accent)', w = 120, h = 30) => { const v = values.filter((x) => x !== undefined); if (v.length < 2) return raw(''); const mx = Math.max(...v), mn = Math.min(...v); const pts = v.map((x, i) => `${(w * i / (v.length - 1)).toFixed(1)},${(h - 3 - (h - 6) * (mx === mn ? .5 : (x - mn) / (mx - mn))).toFixed(1)}`).join(' '); return raw(`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`); };
  return api;
})();
