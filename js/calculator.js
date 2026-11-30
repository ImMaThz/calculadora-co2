/**
 * CarbonTrack — calculator.js
 * ----------------------------------------------------------------------------
 * Motor de cálculo PURO: não acessa DOM nem LocalStorage. Recebe números e
 * devolve objetos com resultados. Isso facilita testes e reuso.
 *
 * Fórmula base:  Emissão (kg CO2e) = Distância (km) × Fator de emissão
 *
 * Depende de: config.js (window.CarbonTrack.CONFIG)
 * ----------------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  const ns = global.CarbonTrack || {};
  const CONFIG = ns.CONFIG;
  if (!CONFIG) {
    throw new Error('[calculator] config.js precisa ser carregado antes de calculator.js.');
  }

  /** Arredonda evitando ruído de ponto flutuante. */
  function round(value, decimals = 2) {
    const p = Math.pow(10, decimals);
    return Math.round((value + Number.EPSILON) * p) / p;
  }

  function assertPositiveNumber(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new TypeError('Valor inválido para ' + name + ': ' + value);
    }
  }

  /**
   * Função central e independente: Emissão = Distância × Fator.
   * @param {number} distanceKm
   * @param {number} factor kg CO2e por km (por passageiro ou por veículo)
   * @returns {number} kg CO2e
   */
  function calculateEmission(distanceKm, factor) {
    assertPositiveNumber(distanceKm, 'distância');
    assertPositiveNumber(factor, 'fator de emissão');
    return distanceKm * factor;
  }

  /**
   * Calcula a emissão de um meio de transporte.
   * @param {string} transportId bike | car | bus | truck
   * @param {{distanceKm:number, travelers:number, busOccupancy:number, payloadTonnes:number}} input
   */
  function calculateTransport(transportId, input) {
    const t = CONFIG.transports[transportId];
    if (!t) throw new Error('Meio de transporte desconhecido: ' + transportId);

    const distanceKm = Number(input.distanceKm);
    const travelers = Math.max(1, Math.floor(Number(input.travelers) || 1));
    const payload = Number(input.payloadTonnes) || CONFIG.defaults.truckPayloadTonnes;

    const base = {
      id: t.id,
      label: t.label,
      category: t.category,
      distanceKm,
      factor: t.factor,
      basis: t.basis,
      vehicles: null,
      vehicleKg: null, // emissão de UM veículo no trajeto
      perPassengerKg: null, // emissão atribuída a cada viajante
      perTonneKg: null, // somente carga
      tripKg: 0 // emissão total do cenário (grupo de viajantes ou viagem do caminhão)
    };

    switch (t.id) {
      case 'bike': {
        const perPassenger = calculateEmission(distanceKm, t.factor);
        return Object.assign(base, {
          vehicles: travelers,
          vehicleKg: perPassenger,
          perPassengerKg: perPassenger,
          tripKg: perPassenger * travelers
        });
      }
      case 'car': {
        const vehicles = Math.ceil(travelers / t.capacity);
        const vehicleKg = calculateEmission(distanceKm, t.factor);
        const tripKg = vehicleKg * vehicles;
        return Object.assign(base, {
          vehicles,
          vehicleKg,
          perPassengerKg: tripKg / travelers,
          tripKg
        });
      }
      case 'bus': {
        // A emissão do ônibus é dividida pelos passageiros a bordo. O grupo do
        // usuário faz parte dessa ocupação (não pode haver menos passageiros
        // a bordo do que viajantes, até o limite de poltronas).
        const requested = Number(input.busOccupancy) || t.defaultOccupancy;
        const occupancy = Math.min(t.capacity, Math.max(requested, Math.min(travelers, t.capacity)));
        const vehicleKg = calculateEmission(distanceKm, t.factor);
        const perPassenger = vehicleKg / occupancy;
        return Object.assign(base, {
          vehicles: Math.ceil(travelers / t.capacity),
          vehicleKg,
          occupancy,
          perPassengerKg: perPassenger,
          tripKg: perPassenger * travelers
        });
      }
      case 'truck': {
        const vehicleKg = calculateEmission(distanceKm, t.factor);
        return Object.assign(base, {
          vehicles: 1,
          vehicleKg,
          perTonneKg: vehicleKg / payload,
          payloadTonnes: payload,
          tripKg: vehicleKg
        });
      }
      default:
        throw new Error('Cálculo não implementado para: ' + transportId);
    }
  }

  /**
   * Calcula todos os meios e identifica o de menor emissão.
   * A comparação de "menor emissão" considera apenas meios de PASSAGEIROS,
   * pois o caminhão tem outra unidade funcional (carga).
   */
  function calculateAll(input) {
    const results = CONFIG.transportOrder.map((id) => calculateTransport(id, input));
    const passenger = results.filter((r) => r.category === 'passenger');
    const lowest = passenger.reduce((min, r) => (r.tripKg < min.tripKg ? r : min), passenger[0]);
    const motorized = passenger.filter((r) => r.factor > 0);
    const lowestMotorized = motorized.reduce((min, r) => (r.tripKg < min.tripKg ? r : min), motorized[0]);
    const highestPassenger = passenger.reduce((max, r) => (r.tripKg > max.tripKg ? r : max), passenger[0]);
    const maxKg = Math.max.apply(null, results.map((r) => r.tripKg));
    return { results, lowest, lowestMotorized, highestPassenger, maxKg };
  }

  /** kg -> toneladas */
  function kgToTonnes(kg) {
    return kg / 1000;
  }

  /**
   * Estima créditos de carbono para compensar uma emissão.
   * Premissa: 1 crédito = 1 t CO2e. Créditos são unidades inteiras, então a
   * quantidade a adquirir é arredondada para cima.
   */
  function calculateCredits(emissionKg, pricePerCredit) {
    assertPositiveNumber(emissionKg, 'emissão');
    assertPositiveNumber(pricePerCredit, 'preço do crédito');
    const tonnes = kgToTonnes(emissionKg);
    const creditsExact = tonnes / CONFIG.carbonCredit.tonnesPerCredit;
    const creditsToBuy = creditsExact > 0 ? Math.ceil(round(creditsExact, 6)) : 0;
    return {
      tonnes,
      creditsExact,
      creditsToBuy,
      pricePerCredit,
      proportionalCost: creditsExact * pricePerCredit,
      cost: creditsToBuy * pricePerCredit
    };
  }

  /**
   * Comparação percentual: quanto `a` emite a menos que `b`.
   * Retorna null quando a referência é zero.
   */
  function percentReduction(a, b) {
    if (!b) return null;
    return ((b - a) / b) * 100;
  }

  ns.Calculator = Object.freeze({
    round,
    calculateEmission,
    calculateTransport,
    calculateAll,
    calculateCredits,
    kgToTonnes,
    percentReduction
  });
  global.CarbonTrack = ns;
})(typeof window !== 'undefined' ? window : globalThis);
