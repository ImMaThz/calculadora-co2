/**
 * CarbonTrack — app.js
 * ----------------------------------------------------------------------------
 * Inicialização e integração: mantém o estado da aplicação, liga eventos do
 * formulário, chama routes.js -> calculator.js -> ui.js e persiste o
 * histórico no LocalStorage.
 *
 * Depende de: config.js, routes.js, calculator.js, ui.js (nesta ordem).
 * ----------------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  const ns = global.CarbonTrack || {};
  const { CONFIG, Routes, Calculator, UI } = ns;
  if (!CONFIG || !Routes || !Calculator || !UI) {
    console.error('[app] Dependências ausentes. Verifique a ordem dos <script> no index.html.');
    return;
  }
  const L = CONFIG.limits;

  /* ------------------------------------------------------------------------
   * Estado
   * ---------------------------------------------------------------------- */
  const state = {
    origin: null,
    destination: null,
    routeKm: null, // distância encontrada na base (ou null)
    lookupToken: 0, // evita condição de corrida em consultas assíncronas
    calc: null, // último resultado de Calculator.calculateAll
    context: null, // dados da viagem calculada
    selected: CONFIG.defaults.selectedTransport,
    entryId: null, // id do registro de histórico do cálculo atual
    history: []
  };

  /* ------------------------------------------------------------------------
   * Persistência (LocalStorage) com tratamento de erros
   * ---------------------------------------------------------------------- */
  const Storage = {
    available: (() => {
      try {
        const k = '__ct_test__';
        global.localStorage.setItem(k, '1');
        global.localStorage.removeItem(k);
        return true;
      } catch (e) {
        return false;
      }
    })(),

    load() {
      if (!this.available) return [];
      try {
        const raw = global.localStorage.getItem(CONFIG.app.storageKey);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        // Descarta registros corrompidos ou de versões incompatíveis
        return parsed.filter((e) =>
          e && typeof e.id === 'string' && typeof e.origin === 'string' && typeof e.destination === 'string' &&
          Number.isFinite(e.distanceKm) && Number.isFinite(e.emissionKg) && typeof e.transportLabel === 'string'
        ).slice(0, CONFIG.app.historyLimit);
      } catch (e) {
        console.warn('[app] Histórico inválido no LocalStorage; reiniciando.', e);
        return [];
      }
    },

    save(entries) {
      if (!this.available) return false;
      try {
        global.localStorage.setItem(CONFIG.app.storageKey, JSON.stringify(entries));
        return true;
      } catch (e) {
        console.warn('[app] Não foi possível salvar o histórico.', e);
        return false;
      }
    }
  };

  function uid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') return global.crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ------------------------------------------------------------------------
   * Elementos
   * ---------------------------------------------------------------------- */
  const el = {
    form: UI.js('trip-form'),
    origin: document.getElementById('origin'),
    destination: document.getElementById('destination'),
    manualToggle: UI.js('manual-toggle'),
    manualDistance: document.getElementById('manual-distance'),
    travelers: document.getElementById('travelers'),
    busOccupancy: document.getElementById('bus-occupancy'),
    payload: document.getElementById('payload'),
    price: document.getElementById('credit-price'),
    swap: UI.js('swap'),
    grid: UI.js('transport-grid'),
    historyBody: UI.js('history-body'),
    historyClear: UI.js('history-clear')
  };

  /* ------------------------------------------------------------------------
   * Autocompletar
   * ---------------------------------------------------------------------- */
  const originAC = UI.createAutocomplete({
    input: el.origin,
    list: document.getElementById('origin-list'),
    search: (q) => Routes.searchCities(q),
    format: Routes.formatCity,
    tag: (city) => (state.destination && Routes.hasRoute(city.id, state.destination.id) ? 'rota cadastrada' : ''),
    onChange: (city) => { state.origin = city; lookupRoute(); }
  });

  const destinationAC = UI.createAutocomplete({
    input: el.destination,
    list: document.getElementById('destination-list'),
    search: (q) => Routes.searchCities(q),
    format: Routes.formatCity,
    tag: (city) => (state.origin && Routes.hasRoute(state.origin.id, city.id) ? 'rota cadastrada' : ''),
    onChange: (city) => { state.destination = city; lookupRoute(); }
  });

  /* ------------------------------------------------------------------------
   * Consulta de distância
   * ---------------------------------------------------------------------- */
  async function lookupRoute() {
    const token = ++state.lookupToken;
    state.routeKm = null;
    const { origin, destination } = state;

    if (!origin || !destination) {
      UI.setRouteStatus('idle', 'Selecione origem e destino para consultar a distância.');
      return;
    }
    if (origin.id === destination.id) {
      UI.setRouteStatus('error', 'Origem e destino são a mesma cidade. Escolha cidades diferentes.');
      return;
    }

    try {
      const result = await Routes.getDistance(origin.id, destination.id);
      if (token !== state.lookupToken) return; // resposta antiga, ignora
      if (result.found) {
        state.routeKm = result.km;
        UI.setRouteStatus('found',
          'Rota cadastrada: <strong>' + UI.formatKm(result.km) + '</strong> — estimativa rodoviária simulada, não navegação em tempo real.');
        if (el.manualToggle.checked && !el.manualDistance.value) UI.setManualMode(false);
      } else {
        UI.setRouteStatus('missing',
          'Rota não cadastrada entre ' + Routes.formatCity(origin) + ' e ' + Routes.formatCity(destination) + '. Informe a distância manualmente.');
        UI.setManualMode(true);
        el.manualDistance.focus({ preventScroll: true });
      }
    } catch (err) {
      if (token !== state.lookupToken) return;
      console.error('[app] Falha ao consultar distância:', err);
      UI.setRouteStatus('error', 'Não foi possível consultar a distância: ' + err.message);
    }
  }

  function swapCities() {
    const o = state.origin;
    const d = state.destination;
    const oText = el.origin.value;
    const dText = el.destination.value;
    state.origin = d;
    state.destination = o;
    // Mantém textos digitados (úteis com distância manual) mesmo sem cidade válida
    if (d) originAC.setCity(d); else { originAC.setCity(null); el.origin.value = dText; }
    if (o) destinationAC.setCity(o); else { destinationAC.setCity(null); el.destination.value = oText; }
    UI.setFieldError(el.origin, '');
    UI.setFieldError(el.destination, '');
    UI.animateSwap();
    lookupRoute();
    if (oText || dText) UI.toast('Origem e destino invertidos.', 'success', 2000);
  }

  /* ------------------------------------------------------------------------
   * Validação
   * ---------------------------------------------------------------------- */
  function readNumber(input) {
    const raw = String(input.value).trim().replace(',', '.');
    if (raw === '') return NaN;
    return Number(raw);
  }

  function validateForm() {
    const errors = [];
    const manual = el.manualToggle.checked;
    const originText = el.origin.value.trim();
    const destinationText = el.destination.value.trim();

    [el.origin, el.destination, el.manualDistance, el.travelers, el.busOccupancy, el.payload].forEach((i) => UI.setFieldError(i, ''));

    // Origem / destino
    if (!originText) errors.push([el.origin, 'Informe a cidade de origem.']);
    else if (!manual && !state.origin) errors.push([el.origin, 'Selecione uma cidade da lista ou use a distância manual.']);
    if (!destinationText) errors.push([el.destination, 'Informe a cidade de destino.']);
    else if (!manual && !state.destination) errors.push([el.destination, 'Selecione uma cidade da lista ou use a distância manual.']);

    const sameCity = state.origin && state.destination
      ? state.origin.id === state.destination.id
      : originText && Routes.normalize(originText) === Routes.normalize(destinationText);
    if (originText && destinationText && sameCity) errors.push([el.destination, 'Origem e destino devem ser diferentes.']);

    // Distância
    let distanceKm = null;
    if (manual) {
      const d = readNumber(el.manualDistance);
      if (!Number.isFinite(d)) errors.push([el.manualDistance, 'Informe a distância em km.']);
      else if (d < L.distanceMin || d > L.distanceMax) errors.push([el.manualDistance, 'Use um valor entre ' + L.distanceMin + ' e ' + UI.formatNumber(L.distanceMax) + ' km.']);
      else distanceKm = d;
    } else if (state.origin && state.destination && !sameCity) {
      if (state.routeKm == null) errors.push([el.manualDistance, 'Rota não cadastrada. Ative a distância manual.']);
      else distanceKm = state.routeKm;
    }

    // Premissas
    const travelers = readNumber(el.travelers);
    if (!Number.isInteger(travelers) || travelers < L.travelersMin || travelers > L.travelersMax) {
      errors.push([el.travelers, 'Use um número inteiro entre ' + L.travelersMin + ' e ' + L.travelersMax + '.']);
    }
    const busOccupancy = readNumber(el.busOccupancy);
    if (!Number.isInteger(busOccupancy) || busOccupancy < L.busOccupancyMin || busOccupancy > L.busOccupancyMax) {
      errors.push([el.busOccupancy, 'Use um número inteiro entre ' + L.busOccupancyMin + ' e ' + L.busOccupancyMax + '.']);
    }
    const payload = readNumber(el.payload);
    if (!Number.isFinite(payload) || payload < L.payloadMin || payload > L.payloadMax) {
      errors.push([el.payload, 'Use um valor entre ' + UI.formatNumber(L.payloadMin) + ' e ' + L.payloadMax + ' t.']);
    }

    // Abre as premissas se o erro estiver lá dentro
    if (errors.some(([input]) => input === el.travelers || input === el.busOccupancy || input === el.payload)) {
      el.travelers.closest('details').open = true;
    }

    return {
      valid: errors.length === 0,
      errors,
      values: {
        distanceKm,
        travelers,
        busOccupancy,
        payloadTonnes: payload,
        manual,
        originLabel: state.origin ? Routes.formatCity(state.origin) : originText,
        destinationLabel: state.destination ? Routes.formatCity(state.destination) : destinationText
      }
    };
  }

  function readPrice() {
    const p = readNumber(el.price);
    if (!Number.isFinite(p) || p < L.priceMin || p > L.priceMax) {
      UI.setFieldError(el.price, 'Informe um preço entre R$ 0 e R$ ' + UI.formatNumber(L.priceMax) + '.');
      return null;
    }
    UI.setFieldError(el.price, '');
    return p;
  }

  /* ------------------------------------------------------------------------
   * Cálculo
   * ---------------------------------------------------------------------- */
  function selectedResult() {
    if (!state.calc) return null;
    return state.calc.results.find((r) => r.id === state.selected) || null;
  }

  function updateCredits() {
    const result = selectedResult();
    if (!result) return;
    const price = readPrice();
    if (price == null) return;
    try {
      UI.renderCredits(Calculator.calculateCredits(result.tripKg, price), result);
    } catch (err) {
      console.error('[app] Erro no cálculo de créditos:', err);
      UI.toast('Não foi possível calcular os créditos.', 'error');
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    originAC.close();
    destinationAC.close();

    const { valid, errors, values } = validateForm();
    if (!valid) {
      errors.forEach(([input, msg]) => UI.setFieldError(input, msg));
      errors[0][0].focus();
      UI.toast(errors[0][1], 'error');
      return;
    }

    UI.setLoading(true);
    // Pequeno atraso proposital apenas para dar feedback visual de processamento
    setTimeout(() => {
      try {
        const calc = Calculator.calculateAll(values);
        state.calc = calc;
        state.context = values;
        UI.showResults(calc, values, state.selected, Calculator.percentReduction);
        updateCredits();
        addHistoryEntry();
        UI.toast('Emissões calculadas com sucesso.');
        UI.scrollTo('resultados');
      } catch (err) {
        console.error('[app] Erro no cálculo:', err);
        UI.toast('Erro ao calcular: ' + err.message, 'error');
      } finally {
        UI.setLoading(false);
      }
    }, 350);
  }

  function selectTransport(id) {
    if (!state.calc || !CONFIG.transports[id] || id === state.selected) return;
    state.selected = id;
    UI.setSelectedCard(id);
    updateCredits();
    updateHistoryEntry();
  }

  /* ------------------------------------------------------------------------
   * Histórico
   * ---------------------------------------------------------------------- */
  function persistAndRender(newestId) {
    if (!Storage.save(state.history) && Storage.available) UI.toast('Não foi possível salvar o histórico neste navegador.', 'warning');
    UI.renderHistory(state.history, newestId);
  }

  function buildEntry(id, date) {
    const r = selectedResult();
    const c = state.context;
    return {
      id,
      date,
      origin: c.originLabel,
      destination: c.destinationLabel,
      distanceKm: c.distanceKm,
      manual: c.manual,
      travelers: c.travelers,
      transportId: r.id,
      transportLabel: r.label,
      emissionKg: Calculator.round(r.tripKg, 3)
    };
  }

  function addHistoryEntry() {
    const entry = buildEntry(uid(), new Date().toISOString());
    state.entryId = entry.id;
    state.history = [entry].concat(state.history).slice(0, CONFIG.app.historyLimit);
    persistAndRender(entry.id);
    if (!Storage.available) UI.toast('LocalStorage indisponível: o histórico não será mantido ao recarregar.', 'warning');
  }

  /** Ao trocar o transporte selecionado, atualiza o registro do cálculo atual. */
  function updateHistoryEntry() {
    const idx = state.history.findIndex((e) => e.id === state.entryId);
    if (idx < 0) return;
    state.history[idx] = buildEntry(state.entryId, state.history[idx].date);
    persistAndRender();
  }

  function deleteHistoryEntry(id) {
    state.history = state.history.filter((e) => e.id !== id);
    if (state.entryId === id) state.entryId = null;
    persistAndRender();
    UI.toast('Registro excluído.');
  }

  let clearTimer = null;
  function handleClearHistory() {
    if (el.historyClear.dataset.confirming !== 'true') {
      UI.setClearConfirming(true);
      clearTimer = setTimeout(() => UI.setClearConfirming(false), 4000);
      return;
    }
    clearTimeout(clearTimer);
    UI.setClearConfirming(false);
    state.history = [];
    state.entryId = null;
    persistAndRender();
    UI.toast('Histórico limpo.');
  }

  /* ------------------------------------------------------------------------
   * Eventos
   * ---------------------------------------------------------------------- */
  function bindEvents() {
    el.form.addEventListener('submit', handleSubmit);
    el.swap.addEventListener('click', swapCities);

    el.manualToggle.addEventListener('change', () => {
      UI.setManualMode(el.manualToggle.checked);
      if (el.manualToggle.checked) {
        el.manualDistance.focus();
        if (state.routeKm != null && !el.manualDistance.value) el.manualDistance.value = state.routeKm;
      }
    });
    el.manualDistance.addEventListener('input', () => UI.setFieldError(el.manualDistance, ''));
    [el.travelers, el.busOccupancy, el.payload].forEach((i) => i.addEventListener('input', () => UI.setFieldError(i, '')));

    el.price.addEventListener('input', () => {
      if (state.calc) updateCredits();
      else readPrice();
    });

    // Seleção de transporte (delegação + navegação por setas no radiogroup)
    el.grid.addEventListener('click', (e) => {
      const card = e.target.closest('.transport-card');
      if (card) selectTransport(card.dataset.transport);
    });
    el.grid.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      const order = CONFIG.transportOrder;
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const next = order[(order.indexOf(state.selected) + step + order.length) % order.length];
      selectTransport(next);
      const card = el.grid.querySelector('[data-transport="' + next + '"]');
      if (card) card.focus();
    });

    el.historyBody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action="delete"]');
      if (!btn) return;
      const row = btn.closest('tr');
      if (row) deleteHistoryEntry(row.dataset.id);
    });
    el.historyClear.addEventListener('click', handleClearHistory);

    UI.js('start-cta').addEventListener('click', () => setTimeout(() => el.origin.focus({ preventScroll: true }), 400));
  }

  /* ------------------------------------------------------------------------
   * Inicialização
   * ---------------------------------------------------------------------- */
  function init() {
    UI.initNavigation();
    UI.setStats(Routes.CITIES.length, Routes.ROUTES.length);
    UI.renderMethodology();
    el.travelers.value = CONFIG.defaults.travelers;
    el.busOccupancy.value = CONFIG.defaults.busOccupancy;
    el.payload.value = CONFIG.defaults.truckPayloadTonnes;
    el.price.value = CONFIG.carbonCredit.defaultPriceBRL;
    el.travelers.min = L.travelersMin; el.travelers.max = L.travelersMax;
    el.busOccupancy.min = L.busOccupancyMin; el.busOccupancy.max = L.busOccupancyMax;
    el.payload.min = L.payloadMin; el.payload.max = L.payloadMax;
    el.manualDistance.min = L.distanceMin; el.manualDistance.max = L.distanceMax;

    state.history = Storage.load();
    UI.renderHistory(state.history);
    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // Exposto apenas para depuração no console do navegador
  ns.App = Object.freeze({ getState: () => JSON.parse(JSON.stringify(state)) });
  global.CarbonTrack = ns;
})(window);
