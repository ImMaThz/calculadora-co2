/**
 * CarbonTrack — routes.js
 * ----------------------------------------------------------------------------
 * Base SIMULADA de cidades e rotas rodoviárias entre cidades brasileiras.
 *
 * ATENÇÃO: as distâncias são ESTIMATIVAS aproximadas de percurso rodoviário,
 * arredondadas, para fins de demonstração. Não são dados de navegação em
 * tempo real e podem divergir de rotas reais (desvios, pedágios, obras).
 *
 * A consulta é feita pela função assíncrona `getDistance()`. Por ser async,
 * pode ser trocada no futuro por uma chamada a uma API de mapas sem alterar
 * quem a utiliza (app.js).
 * ----------------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  /** Cidades disponíveis no autocompletar. `id` é a chave usada nas rotas. */
  const CITIES = Object.freeze([
    { id: 'curitiba-pr', name: 'Curitiba', state: 'PR' },
    { id: 'guarapuava-pr', name: 'Guarapuava', state: 'PR' },
    { id: 'londrina-pr', name: 'Londrina', state: 'PR' },
    { id: 'maringa-pr', name: 'Maringá', state: 'PR' },
    { id: 'ponta-grossa-pr', name: 'Ponta Grossa', state: 'PR' },
    { id: 'cascavel-pr', name: 'Cascavel', state: 'PR' },
    { id: 'foz-do-iguacu-pr', name: 'Foz do Iguaçu', state: 'PR' },
    { id: 'florianopolis-sc', name: 'Florianópolis', state: 'SC' },
    { id: 'joinville-sc', name: 'Joinville', state: 'SC' },
    { id: 'blumenau-sc', name: 'Blumenau', state: 'SC' },
    { id: 'porto-alegre-rs', name: 'Porto Alegre', state: 'RS' },
    { id: 'caxias-do-sul-rs', name: 'Caxias do Sul', state: 'RS' },
    { id: 'pelotas-rs', name: 'Pelotas', state: 'RS' },
    { id: 'sao-paulo-sp', name: 'São Paulo', state: 'SP' },
    { id: 'campinas-sp', name: 'Campinas', state: 'SP' },
    { id: 'santos-sp', name: 'Santos', state: 'SP' },
    { id: 'ribeirao-preto-sp', name: 'Ribeirão Preto', state: 'SP' },
    { id: 'rio-de-janeiro-rj', name: 'Rio de Janeiro', state: 'RJ' },
    { id: 'belo-horizonte-mg', name: 'Belo Horizonte', state: 'MG' },
    { id: 'vitoria-es', name: 'Vitória', state: 'ES' },
    { id: 'brasilia-df', name: 'Brasília', state: 'DF' }
  ].map(Object.freeze));

  /** Rotas (bidirecionais). Distâncias rodoviárias estimadas, em km. */
  const ROUTES = Object.freeze([
    ['curitiba-pr', 'sao-paulo-sp', 408],
    ['curitiba-pr', 'florianopolis-sc', 300],
    ['curitiba-pr', 'porto-alegre-rs', 711],
    ['curitiba-pr', 'rio-de-janeiro-rj', 852],
    ['curitiba-pr', 'belo-horizonte-mg', 1004],
    ['curitiba-pr', 'guarapuava-pr', 256],
    ['curitiba-pr', 'londrina-pr', 381],
    ['curitiba-pr', 'maringa-pr', 425],
    ['curitiba-pr', 'joinville-sc', 130],
    ['curitiba-pr', 'blumenau-sc', 225],
    ['curitiba-pr', 'ponta-grossa-pr', 114],
    ['curitiba-pr', 'cascavel-pr', 495],
    ['curitiba-pr', 'foz-do-iguacu-pr', 637],
    ['curitiba-pr', 'campinas-sp', 495],
    ['curitiba-pr', 'santos-sp', 400],
    ['curitiba-pr', 'brasilia-df', 1366],
    ['guarapuava-pr', 'ponta-grossa-pr', 165],
    ['guarapuava-pr', 'cascavel-pr', 250],
    ['guarapuava-pr', 'maringa-pr', 285],
    ['guarapuava-pr', 'londrina-pr', 330],
    ['guarapuava-pr', 'foz-do-iguacu-pr', 390],
    ['londrina-pr', 'maringa-pr', 100],
    ['londrina-pr', 'ponta-grossa-pr', 280],
    ['londrina-pr', 'sao-paulo-sp', 535],
    ['maringa-pr', 'cascavel-pr', 300],
    ['maringa-pr', 'sao-paulo-sp', 640],
    ['cascavel-pr', 'foz-do-iguacu-pr', 143],
    ['ponta-grossa-pr', 'sao-paulo-sp', 445],
    ['florianopolis-sc', 'joinville-sc', 180],
    ['florianopolis-sc', 'blumenau-sc', 150],
    ['florianopolis-sc', 'porto-alegre-rs', 470],
    ['florianopolis-sc', 'sao-paulo-sp', 705],
    ['joinville-sc', 'blumenau-sc', 100],
    ['joinville-sc', 'sao-paulo-sp', 540],
    ['porto-alegre-rs', 'caxias-do-sul-rs', 128],
    ['porto-alegre-rs', 'pelotas-rs', 260],
    ['porto-alegre-rs', 'sao-paulo-sp', 1120],
    ['caxias-do-sul-rs', 'florianopolis-sc', 420],
    ['sao-paulo-sp', 'rio-de-janeiro-rj', 430],
    ['sao-paulo-sp', 'belo-horizonte-mg', 586],
    ['sao-paulo-sp', 'campinas-sp', 95],
    ['sao-paulo-sp', 'santos-sp', 72],
    ['sao-paulo-sp', 'ribeirao-preto-sp', 315],
    ['sao-paulo-sp', 'vitoria-es', 940],
    ['sao-paulo-sp', 'brasilia-df', 1015],
    ['campinas-sp', 'ribeirao-preto-sp', 225],
    ['campinas-sp', 'rio-de-janeiro-rj', 495],
    ['rio-de-janeiro-rj', 'belo-horizonte-mg', 440],
    ['rio-de-janeiro-rj', 'vitoria-es', 520],
    ['belo-horizonte-mg', 'vitoria-es', 524],
    ['belo-horizonte-mg', 'brasilia-df', 740],
    ['ribeirao-preto-sp', 'belo-horizonte-mg', 520]
  ].map(Object.freeze));

  const cityById = new Map(CITIES.map((c) => [c.id, c]));

  /** Índice "a|b" -> km, nos dois sentidos, para consulta O(1). */
  const routeIndex = new Map();
  ROUTES.forEach(([a, b, km]) => {
    if (!cityById.has(a) || !cityById.has(b)) {
      // Falha de integridade da base: avisa no console sem quebrar a aplicação.
      console.warn('[routes] Rota ignorada, cidade inexistente:', a, b);
      return;
    }
    routeIndex.set(a + '|' + b, km);
    routeIndex.set(b + '|' + a, km);
  });

  /** Remove acentos e normaliza para comparação de texto. */
  function normalize(text) {
    return String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
  }

  /** "Curitiba - PR" */
  function formatCity(city) {
    return city ? city.name + ' - ' + city.state : '';
  }

  function getCityById(id) {
    return cityById.get(id) || null;
  }

  /**
   * Busca cidades pelo nome ou UF (sem diferenciar acentos/maiúsculas).
   * Resultados que COMEÇAM com o termo aparecem primeiro.
   */
  function searchCities(query, limit = 8) {
    const q = normalize(query).replace(/\s*-\s*/g, ' ');
    if (!q) return CITIES.slice(0, limit);
    const scored = [];
    CITIES.forEach((city) => {
      const name = normalize(city.name);
      const full = normalize(city.name + ' ' + city.state);
      let score = -1;
      if (name.startsWith(q)) score = 0;
      else if (full.startsWith(q)) score = 1;
      else if (name.split(' ').some((w) => w.startsWith(q))) score = 2;
      else if (full.includes(q)) score = 3;
      if (score >= 0) scored.push({ city, score });
    });
    return scored
      .sort((x, y) => x.score - y.score || x.city.name.localeCompare(y.city.name, 'pt-BR'))
      .slice(0, limit)
      .map((s) => s.city);
  }

  /** Converte o texto digitado ("Curitiba - PR" ou "curitiba") em cidade, se houver correspondência exata. */
  function findCityByLabel(label) {
    const q = normalize(label).replace(/\s*-\s*/g, ' ');
    if (!q) return null;
    return (
      CITIES.find((c) => normalize(c.name + ' ' + c.state) === q) ||
      CITIES.find((c) => normalize(c.name) === q) ||
      null
    );
  }

  function hasRoute(originId, destinationId) {
    return routeIndex.has(originId + '|' + destinationId);
  }

  /**
   * Consulta a distância entre duas cidades.
   * Interface pensada para ser substituída por uma API de mapas:
   *
   * @param {string} originId
   * @param {string} destinationId
   * @returns {Promise<{found:boolean, km:number|null, source:string}>}
   */
  async function getDistance(originId, destinationId) {
    if (!cityById.has(originId) || !cityById.has(destinationId)) {
      throw new Error('Cidade de origem ou destino inválida.');
    }
    if (originId === destinationId) {
      throw new Error('Origem e destino devem ser cidades diferentes.');
    }
    const km = routeIndex.get(originId + '|' + destinationId);
    return {
      found: typeof km === 'number',
      km: typeof km === 'number' ? km : null,
      source: 'Base local simulada (estimativa rodoviária)'
    };
  }

  global.CarbonTrack = global.CarbonTrack || {};
  global.CarbonTrack.Routes = Object.freeze({
    CITIES,
    ROUTES,
    normalize,
    formatCity,
    getCityById,
    searchCities,
    findCityByLabel,
    hasRoute,
    getDistance
  });
})(typeof window !== 'undefined' ? window : globalThis);
