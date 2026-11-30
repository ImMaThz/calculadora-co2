/**
 * CarbonTrack — ui.js
 * ----------------------------------------------------------------------------
 * Camada de apresentação: tudo que lê ou altera o DOM fica aqui.
 * Não faz cálculos nem acessa LocalStorage — recebe dados prontos de app.js.
 *
 * Depende de: config.js
 * ----------------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  const ns = global.CarbonTrack || {};
  const CONFIG = ns.CONFIG;
  if (!CONFIG) throw new Error('[ui] config.js precisa ser carregado antes de ui.js.');

  const $ = (sel, root = document) => root.querySelector(sel);
  const js = (name, root = document) => root.querySelector('[data-js="' + name + '"]');

  /* ------------------------------------------------------------------------
   * Formatação (pt-BR)
   * ---------------------------------------------------------------------- */
  const LOCALE = CONFIG.app.locale;
  const numberFormatters = {};
  function formatNumber(value, maxDecimals = 2, minDecimals = 0) {
    const key = maxDecimals + '|' + minDecimals;
    if (!numberFormatters[key]) {
      numberFormatters[key] = new Intl.NumberFormat(LOCALE, {
        minimumFractionDigits: minDecimals,
        maximumFractionDigits: maxDecimals
      });
    }
    return numberFormatters[key].format(value);
  }
  const currencyFormatter = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CONFIG.app.currency });
  const formatCurrency = (v) => currencyFormatter.format(v);
  const formatKm = (km) => formatNumber(km, 1) + ' km';

  /** kg com casas decimais adaptativas. */
  function formatKg(kg) {
    if (kg === 0) return '0 kg';
    if (kg < 1) return formatNumber(kg, 3) + ' kg';
    if (kg < 100) return formatNumber(kg, 2) + ' kg';
    return formatNumber(kg, 1) + ' kg';
  }
  function formatTonnes(kg) {
    const t = kg / 1000;
    if (t === 0) return '0 t';
    if (t < 0.001) return '< 0,001 t';
    return formatNumber(t, t < 10 ? 3 : 2) + ' t';
  }
  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(LOCALE) + ' ' + d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  }
  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ------------------------------------------------------------------------
   * Ícones (SVG inline, sem dependências)
   * ---------------------------------------------------------------------- */
  const ICONS = {
    bike: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 5.5a2 2 0 100-4 2 2 0 000 4zM5 12a5 5 0 100 10 5 5 0 000-10zm0 8.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7zm5.8-10l2.4-2.4.8.8c1.3 1.3 3 2.1 5 2.1V9c-1.5 0-2.7-.6-3.6-1.5l-1.9-1.9c-.5-.4-1-.6-1.6-.6s-1.1.2-1.4.6L7.8 8.4c-.4.4-.6.9-.6 1.4 0 .6.2 1.1.6 1.4L11 14v5h2v-6.2l-2.2-2.3zM19 12a5 5 0 100 10 5 5 0 000-10zm0 8.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z"/></svg>',
    car: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 6c-.2-.6-.8-1-1.4-1h-11c-.7 0-1.2.4-1.4 1L3 12v8c0 .6.5 1 1 1h1c.6 0 1-.4 1-1v-1h12v1c0 .6.5 1 1 1h1c.6 0 1-.4 1-1v-8l-2.1-6zM6.5 16a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm11 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3zM5 11l1.5-4.5h11L19 11H5z"/></svg>',
    bus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16c0 .9.4 1.7 1 2.2V20c0 .6.5 1 1 1h1c.6 0 1-.4 1-1v-1h8v1c0 .6.4 1 1 1h1c.6 0 1-.4 1-1v-1.8c.6-.5 1-1.3 1-2.2V6c0-3.5-3.6-4-8-4s-8 .5-8 4v10zm3.5 1a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm9 0a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm1.5-6H6V6h12v5z"/></svg>',
    truck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2a3 3 0 006 0h6a3 3 0 006 0h2v-5l-3-4zM6 18.5a1.5 1.5 0 110-3 1.5 1.5 0 010 3zm13.5-9l2 2.5H17V9.5h2.5zM18 18.5a1.5 1.5 0 110-3 1.5 1.5 0 010 3z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M17 8C8 10 5.9 16.2 3.8 21.3l1.9.7.9-2.3c.5.2 1 .3 1.4.3C19 20 22 3 22 3c-1 2-8 2.3-13 3.3S2 11.5 2 13.5s1.8 3.8 1.8 3.8C7 8 17 8 17 8z"/></svg>',
    check: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z"/></svg>',
    info: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 100 20 10 10 0 000-20z"/></svg>',
    warn: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>',
    trash: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19a2 2 0 002 2h8a2 2 0 002-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>'
  };
  const MODE_COLORS = { bike: 'var(--mode-bike)', car: 'var(--mode-car)', bus: 'var(--mode-bus)', truck: 'var(--mode-truck)' };

  /* ------------------------------------------------------------------------
   * Toasts (feedback de ações)
   * ---------------------------------------------------------------------- */
  function toast(message, type = 'success', duration = 3600) {
    const region = js('toasts');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast' + (type !== 'success' ? ' toast--' + type : '');
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = (type === 'success' ? ICONS.check : type === 'error' ? ICONS.warn : ICONS.info) + '<span>' + escapeHTML(message) + '</span>';
    region.appendChild(el);
    while (region.children.length > 3) region.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('is-leaving');
      el.addEventListener('animationend', () => el.remove(), { once: true });
      setTimeout(() => el.remove(), 400); // garantia caso animações estejam desativadas
    }, duration);
  }

  /* ------------------------------------------------------------------------
   * Validação visual de campos
   * ---------------------------------------------------------------------- */
  function setFieldError(input, message) {
    if (!input) return;
    const errorEl = document.getElementById(input.id + '-error');
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.classList.remove('is-valid');
      if (errorEl) errorEl.textContent = message;
      input.classList.remove('is-shaking');
      void input.offsetWidth; // reinicia a animação
      input.classList.add('is-shaking');
    } else {
      input.removeAttribute('aria-invalid');
      if (errorEl) errorEl.textContent = '';
    }
  }
  function setFieldValid(input, valid) {
    if (input) input.classList.toggle('is-valid', !!valid);
  }

  /* ------------------------------------------------------------------------
   * Autocompletar acessível (padrão ARIA combobox + listbox)
   * ---------------------------------------------------------------------- */
  /**
   * @param {Object} opts
   * @param {HTMLInputElement} opts.input
   * @param {HTMLUListElement} opts.list
   * @param {(q:string)=>Array} opts.search  função de busca de cidades
   * @param {(city)=>string}   opts.format  formata a cidade para o campo
   * @param {(city)=>string=}  opts.tag     texto auxiliar opcional por item
   * @param {(city|null)=>void} opts.onChange chamada ao selecionar/limpar
   */
  function createAutocomplete(opts) {
    const { input, list, search, format, onChange } = opts;
    const tag = opts.tag || (() => '');
    let items = [];
    let activeIndex = -1;
    let selected = null;

    function highlight(text, query) {
      const safe = escapeHTML(text);
      const q = (query || '').trim();
      if (!q) return safe;
      const plain = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const needle = q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const idx = plain.indexOf(needle);
      if (idx < 0) return safe;
      return escapeHTML(text.slice(0, idx)) + '<mark>' + escapeHTML(text.slice(idx, idx + q.length)) + '</mark>' + escapeHTML(text.slice(idx + q.length));
    }

    function open() {
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }
    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIndex = -1;
    }

    function render(query) {
      items = search(query);
      list.innerHTML = '';
      if (!items.length) {
        const li = document.createElement('li');
        li.className = 'autocomplete__empty';
        li.setAttribute('role', 'presentation');
        li.textContent = 'Cidade não encontrada na base. Você pode usar a distância manual.';
        list.appendChild(li);
      }
      items.forEach((city, i) => {
        const li = document.createElement('li');
        li.className = 'autocomplete__item';
        li.id = list.id + '-opt-' + i;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        const extra = tag(city);
        li.innerHTML = '<span>' + highlight(city.name, query) + '</span>' +
          (extra ? '<span class="autocomplete__tag">' + escapeHTML(extra) + '</span>' : '') +
          '<span class="autocomplete__state">' + escapeHTML(city.state) + '</span>';
        // mousedown evita perder o foco antes do clique
        li.addEventListener('mousedown', (e) => { e.preventDefault(); choose(i); });
        list.appendChild(li);
      });
      activeIndex = -1;
      open();
    }

    function setActive(i) {
      const options = list.querySelectorAll('[role="option"]');
      if (!options.length) return;
      activeIndex = (i + options.length) % options.length;
      options.forEach((o, idx) => o.setAttribute('aria-selected', String(idx === activeIndex)));
      const active = options[activeIndex];
      input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({ block: 'nearest' });
    }

    function choose(i) {
      const city = items[i];
      if (!city) return;
      setCity(city);
      close();
    }

    function setCity(city, silent) {
      const changed = (selected && selected.id) !== (city && city.id);
      selected = city || null;
      input.value = city ? format(city) : '';
      setFieldError(input, '');
      setFieldValid(input, !!city);
      if (!silent && changed) onChange(selected);
    }

    input.addEventListener('input', () => {
      if (selected) {
        selected = null;
        setFieldValid(input, false);
        onChange(null);
      }
      setFieldError(input, '');
      render(input.value);
    });
    input.addEventListener('focus', () => { if (!selected) render(input.value); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) render(input.value); setActive(activeIndex + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (list.hidden) render(input.value); setActive(activeIndex - 1); }
      else if (e.key === 'Enter' && !list.hidden && activeIndex >= 0) { e.preventDefault(); choose(activeIndex); }
      else if (e.key === 'Escape') { close(); }
      else if (e.key === 'Tab' && !list.hidden && activeIndex >= 0) { choose(activeIndex); }
    });
    input.addEventListener('blur', () => setTimeout(close, 120));

    return {
      getCity: () => selected,
      getText: () => input.value.trim(),
      setCity: (city) => setCity(city, true),
      refresh: () => { if (!list.hidden) render(input.value); },
      close
    };
  }

  /* ------------------------------------------------------------------------
   * Formulário
   * ---------------------------------------------------------------------- */
  function setRouteStatus(state, text) {
    const box = js('route-status');
    if (!box) return;
    box.dataset.state = state;
    const icon = state === 'found' ? ICONS.check : state === 'idle' ? ICONS.info : ICONS.warn;
    box.innerHTML = icon + '<span data-js="route-status-text">' + text + '</span>';
  }

  function setManualMode(enabled) {
    const toggle = js('manual-toggle');
    const input = document.getElementById('manual-distance');
    toggle.checked = enabled;
    input.disabled = !enabled;
    if (!enabled) setFieldError(input, '');
  }

  function setLoading(loading) {
    const btn = js('submit');
    btn.classList.toggle('is-loading', loading);
    btn.disabled = loading;
    btn.querySelector('span').textContent = loading ? 'Calculando…' : 'Calcular emissões';
  }

  function animateSwap() {
    const btn = js('swap');
    btn.classList.toggle('is-rotating');
  }

  /* ------------------------------------------------------------------------
   * Resultados
   * ---------------------------------------------------------------------- */
  function renderSummary(ctx) {
    js('trip-summary').innerHTML = [
      ['Origem', ctx.originLabel],
      ['Destino', ctx.destinationLabel],
      ['Distância', formatKm(ctx.distanceKm) + (ctx.manual ? ' (manual)' : ' (estimada)')],
      ['Viajantes', String(ctx.travelers)]
    ].map(([k, v]) => '<div class="trip-summary__item"><dt>' + k + '</dt><dd>' + escapeHTML(v) + '</dd></div>').join('');
    js('results-summary').textContent = 'Estimativas para ' + ctx.originLabel + ' → ' + ctx.destinationLabel + '. Clique em um card para escolhê-lo na compensação.';
  }

  function cardMeta(r, travelers) {
    const t = CONFIG.transports[r.id];
    const lines = [];
    if (r.category === 'freight') {
      lines.push('Por tonelada: <strong>' + formatKg(r.perTonneKg) + '</strong> (' + formatNumber(r.payloadTonnes, 1) + ' t)');
      lines.push('Fator: <strong>' + formatNumber(t.factor, 3) + '</strong> kg/km (' + formatNumber(t.kmPerLitre, 1) + ' km/L)');
    } else if (r.id === 'bike') {
      lines.push('Emissão operacional direta nula');
      lines.push('Por passageiro: <strong>0 kg</strong>');
    } else if (r.id === 'car') {
      lines.push('Por passageiro: <strong>' + formatKg(r.perPassengerKg) + '</strong>');
      lines.push('Veículo inteiro: <strong>' + formatKg(r.vehicleKg) + '</strong>' + (r.vehicles > 1 ? ' × ' + r.vehicles + ' carros' : ''));
    } else if (r.id === 'bus') {
      lines.push('Por passageiro: <strong>' + formatKg(r.perPassengerKg) + '</strong>');
      lines.push('Ônibus inteiro: <strong>' + formatKg(r.vehicleKg) + '</strong> ÷ ' + r.occupancy + ' pass.');
    }
    if (r.tripKg > 0) lines.push('Em toneladas: <strong>' + formatTonnes(r.tripKg) + '</strong>');
    return lines.map((l) => '<span>' + l + '</span>').join('');
  }

  function renderCards(calc, ctx, selectedId) {
    const grid = js('transport-grid');
    const max = calc.maxKg || 1;
    grid.innerHTML = '';
    calc.results.forEach((r, i) => {
      const isLowest = r.id === calc.lowest.id;
      const isFreight = r.category === 'freight';
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'transport-card transport-card--' + r.id + (isLowest ? ' transport-card--lowest' : '');
      card.style.setProperty('--i', i);
      card.dataset.transport = r.id;
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', String(r.id === selectedId));
      card.setAttribute('tabindex', r.id === selectedId ? '0' : '-1');
      const unit = isFreight ? 'viagem do veículo de carga' : (ctx.travelers > 1 ? 'total p/ ' + ctx.travelers + ' viajantes' : 'por passageiro');
      const badges = [];
      if (isLowest) badges.push('<span class="badge badge--success">' + ICONS.check + ' Menor emissão</span>');
      if (!isLowest && calc.lowestMotorized && r.id === calc.lowestMotorized.id) badges.push('<span class="badge badge--success">Melhor motorizado</span>');
      if (isFreight) badges.push('<span class="badge badge--neutral">Carga · outra unidade</span>');
      const pct = max > 0 ? (r.tripKg / max) * 100 : 0;
      card.innerHTML =
        '<div class="transport-card__top"><span class="transport-card__icon">' + ICONS[r.id] + '</span><span class="transport-card__check" aria-hidden="true"></span></div>' +
        '<div><div class="transport-card__name">' + escapeHTML(r.label) + '</div><div class="transport-card__unit">' + unit + '</div></div>' +
        '<div class="transport-card__value">' + formatNumber(r.tripKg, r.tripKg < 100 ? 2 : 1) + ' <small>kg CO₂</small></div>' +
        '<div class="transport-card__meta">' + cardMeta(r, ctx.travelers) + '</div>' +
        '<div class="transport-card__badges">' + badges.join('') + '</div>' +
        '<div class="transport-card__meter" aria-hidden="true"><div class="transport-card__meter-fill" data-pct="' + pct + '"></div></div>';
      card.setAttribute('aria-label', r.label + ': ' + formatKg(r.tripKg) + ' de CO₂, ' + unit + (isLowest ? ', menor emissão' : ''));
      grid.appendChild(card);
    });
    // anima os medidores após a inserção
    requestAnimationFrame(() => requestAnimationFrame(() => {
      grid.querySelectorAll('.transport-card__meter-fill').forEach((el) => { el.style.width = Math.max(Number(el.dataset.pct), 1.5) + '%'; });
    }));
  }

  function setSelectedCard(id) {
    js('transport-grid').querySelectorAll('.transport-card').forEach((c) => {
      const on = c.dataset.transport === id;
      c.setAttribute('aria-checked', String(on));
      c.setAttribute('tabindex', on ? '0' : '-1');
    });
  }

  function renderChart(calc) {
    const chart = js('chart');
    const max = calc.maxKg || 1;
    chart.innerHTML = '';
    const descr = [];
    calc.results.forEach((r) => {
      const pct = (r.tripKg / max) * 100;
      const row = document.createElement('div');
      row.className = 'bar-chart__row';
      const inside = pct > 72;
      row.innerHTML =
        '<span class="bar-chart__label">' + escapeHTML(r.label) + '</span>' +
        '<div class="bar-chart__track" style="--pct:0%">' +
        '<div class="bar-chart__bar' + (r.category === 'freight' ? ' bar-chart__bar--freight' : '') + '" style="--bar-color:' + MODE_COLORS[r.id] + '"></div>' +
        '<span class="bar-chart__value' + (inside ? ' bar-chart__value--inside' : '') + '">' + formatKg(r.tripKg) + '</span>' +
        '</div>';
      chart.appendChild(row);
      descr.push(r.label + ' ' + formatKg(r.tripKg));
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const track = row.querySelector('.bar-chart__track');
        track.style.setProperty('--pct', pct + '%');
        row.querySelector('.bar-chart__bar').style.width = pct + '%';
      }));
    });
    chart.setAttribute('aria-label', 'Gráfico de barras, emissão total em kg de CO₂ fóssil: ' + descr.join('; ') + '.');
  }

  function renderInsight(calc, ctx, percentReduction) {
    const byId = {};
    calc.results.forEach((r) => { byId[r.id] = r; });
    const car = byId.car;
    const bus = byId.bus;
    const best = calc.lowestMotorized;
    const savedVsCar = car.tripKg - best.tripKg;
    const pct = percentReduction(best.tripKg, car.tripKg);
    const tips = [];
    if (ctx.distanceKm > 80) tips.push('Para ' + formatKm(ctx.distanceKm) + ', a bicicleta pode não ser viável; nesse caso, prefira o ' + best.label.toLowerCase() + '.');
    if (ctx.travelers === 1) tips.push('Dividir o carro com mais pessoas reduz a emissão por passageiro (aumente os viajantes nas premissas).');
    else tips.push('Com ' + ctx.travelers + ' viajantes, cada pessoa no carro responde por ' + formatKg(car.perPassengerKg) + '.');
    tips.push('O caminhão aparece como referência de transporte de carga e não concorre com os meios de passageiros.');

    js('insight').innerHTML =
      '<span class="insight-card__icon">' + ICONS.leaf + '</span>' +
      '<h3 class="insight-card__title">A bicicleta é a opção de menor emissão</h3>' +
      '<p>Ela não tem emissão operacional direta. ' +
      (best.id !== car.id && savedVsCar > 0
        ? 'Entre os motorizados, o <strong>' + best.label.toLowerCase() + '</strong> emite <strong>' + formatKg(best.tripKg) + '</strong>, cerca de <strong>' + formatNumber(pct, 0) + '% menos</strong> que o carro — evitando ≈ <strong>' + formatKg(savedVsCar) + '</strong> de CO₂ neste trajeto.'
        : 'Entre os motorizados, o carro (' + formatKg(car.tripKg) + ') e o ônibus (' + formatKg(bus.tripKg) + ') ficam próximos com esta ocupação.') +
      '</p>' +
      '<ul class="insight-card__list">' + tips.map((t) => '<li>' + escapeHTML(t) + '</li>').join('') + '</ul>';
  }

  function showResults(calc, ctx, selectedId, percentReduction) {
    js('results-empty').hidden = true;
    js('results').hidden = false;
    renderSummary(ctx);
    renderCards(calc, ctx, selectedId);
    renderChart(calc);
    renderInsight(calc, ctx, percentReduction);
  }

  /* ------------------------------------------------------------------------
   * Créditos
   * ---------------------------------------------------------------------- */
  function bump(el) {
    const card = el.closest('.metric');
    if (!card) return;
    card.classList.remove('is-updated');
    void card.offsetWidth;
    card.classList.add('is-updated');
  }

  function renderCredits(credits, result) {
    if (!credits || !result) {
      js('credits-selected').textContent = '—';
      return;
    }
    const unitNote = result.category === 'freight' ? ' (viagem do caminhão)' : '';
    js('credits-selected').textContent = result.label + unitNote;
    const tonnesEl = js('credits-tonnes');
    tonnesEl.textContent = formatTonnes(result.tripKg) + ' CO₂';
    js('credits-kg').textContent = formatKg(result.tripKg) + ' no trajeto';
    js('credits-count').textContent = credits.creditsToBuy + (credits.creditsToBuy === 1 ? ' crédito' : ' créditos');
    js('credits-exact').textContent = credits.creditsToBuy === 0
      ? 'Sem emissão a compensar'
      : 'Necessidade exata: ' + formatNumber(credits.creditsExact, 4) + ' (arredondado para cima)';
    js('credits-cost').textContent = formatCurrency(credits.cost);
    js('credits-proportional').textContent = credits.creditsToBuy === 0
      ? 'Nada a compensar'
      : 'Valor proporcional: ' + formatCurrency(credits.proportionalCost) + ' · ' + formatCurrency(credits.pricePerCredit) + '/crédito';
    [tonnesEl, js('credits-count'), js('credits-cost')].forEach(bump);
  }

  /* ------------------------------------------------------------------------
   * Histórico
   * ---------------------------------------------------------------------- */
  function renderHistory(entries, newestId) {
    const body = js('history-body');
    const empty = !entries.length;
    js('history-empty').hidden = !empty;
    js('history-wrap').hidden = empty;
    js('history-clear').disabled = empty;
    body.innerHTML = entries.map((e) =>
      '<tr class="' + (e.id === newestId ? 'history__row--new' : '') + '" data-id="' + escapeHTML(e.id) + '">' +
      '<td data-label="Data">' + escapeHTML(formatDate(e.date)) + '</td>' +
      '<td data-label="Origem">' + escapeHTML(e.origin) + '</td>' +
      '<td data-label="Destino">' + escapeHTML(e.destination) + '</td>' +
      '<td data-label="Distância">' + escapeHTML(formatKm(e.distanceKm)) + (e.manual ? ' <small>(manual)</small>' : '') + '</td>' +
      '<td data-label="Transporte"><span class="history__mode"><span class="history__dot" style="--dot:' + (MODE_COLORS[e.transportId] || 'var(--color-green-600)') + '"></span>' + escapeHTML(e.transportLabel) + '</span></td>' +
      '<td data-label="Emissão"><strong>' + escapeHTML(formatKg(e.emissionKg)) + '</strong></td>' +
      '<td><button class="history__delete" type="button" data-action="delete" aria-label="Excluir cálculo de ' + escapeHTML(e.origin) + ' para ' + escapeHTML(e.destination) + '">' + ICONS.trash + '</button></td>' +
      '</tr>'
    ).join('');
  }

  /** Botão de limpar com confirmação em dois cliques (sem diálogos nativos). */
  function setClearConfirming(confirming) {
    const btn = js('history-clear');
    btn.dataset.confirming = confirming ? 'true' : '';
    btn.lastChild.textContent = confirming ? ' Confirmar limpeza' : ' Limpar histórico';
  }

  /* ------------------------------------------------------------------------
   * Metodologia (gerada a partir do config.js — sem duplicar números)
   * ---------------------------------------------------------------------- */
  function renderMethodology() {
    const body = js('method-body');
    if (!body) return;
    body.innerHTML = CONFIG.transportOrder.map((id) => {
      const t = CONFIG.transports[id];
      const fuel = t.fuel ? CONFIG.fuels[t.fuel] : null;
      const factor = formatNumber(t.factor, 4) + '<small>kg CO₂ / km do veículo</small>';
      const basis = fuel
        ? escapeHTML(fuel.label) + '<small>' + formatNumber(fuel.fossilKgPerLitre, 3) + ' kg CO₂ fóssil/L · ' + formatNumber(t.kmPerLitre, 1) + ' km/L</small>'
        : 'Sem combustível';
      return '<tr><td>' + escapeHTML(t.label) + (t.category === 'freight' ? '<small>Unidade funcional: carga</small>' : '') +
        '</td><td>' + factor + '</td><td>' + basis + '</td><td>' + escapeHTML(t.source) +
        '<small>' + escapeHTML(t.assumption) + '</small></td></tr>';
    }).join('');
  }

  /* ------------------------------------------------------------------------
   * Navegação: menu mobile, cabeçalho e link ativo
   * ---------------------------------------------------------------------- */
  function initNavigation() {
    const toggle = js('nav-toggle');
    const nav = js('nav');
    const header = $('.header');
    const close = () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); };

    toggle.addEventListener('click', () => {
      const open = !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if ('IntersectionObserver' in window) {
      const links = Array.from(document.querySelectorAll('.nav__link'));
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id));
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach((l) => {
        const target = document.querySelector(l.getAttribute('href'));
        if (target) observer.observe(target);
      });
    }
  }

  function setStats(cities, routes) {
    js('stat-cities').textContent = cities;
    js('stat-routes').textContent = routes;
    const year = js('year');
    if (year) year.textContent = new Date().getFullYear();
  }

  function scrollTo(id) {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  ns.UI = Object.freeze({
    js,
    formatNumber,
    formatKg,
    formatTonnes,
    formatKm,
    formatCurrency,
    toast,
    setFieldError,
    setFieldValid,
    createAutocomplete,
    setRouteStatus,
    setManualMode,
    setLoading,
    animateSwap,
    showResults,
    setSelectedCard,
    renderCredits,
    renderHistory,
    setClearConfirming,
    renderMethodology,
    initNavigation,
    setStats,
    scrollTo
  });
  global.CarbonTrack = ns;
})(window);
