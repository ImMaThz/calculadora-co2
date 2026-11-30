/**
 * CarbonTrack — config.js
 * ----------------------------------------------------------------------------
 * Fonte única de parâmetros da aplicação: combustíveis, consumo, ocupação,
 * fatores de emissão derivados, preço do crédito de carbono e limites.
 *
 * Nenhum outro arquivo deve conter números "mágicos" de emissão. Para mudar
 * uma premissa, altere apenas este arquivo.
 *
 * MODELO BRASILEIRO (contabilização no padrão GHG Protocol):
 *   Fator do veículo (kg CO2/km) = CO2 fóssil por litro do combustível
 *                                  ÷ consumo do veículo (km/L)
 *
 *  - Gasolina C (E30): 30% de etanol anidro desde 01/08/2025 (CNPE/MME).
 *  - Diesel B (B15): 15% de biodiesel desde 01/08/2025 (CNPE/MME).
 *  - O CO2 da parcela renovável (etanol/biodiesel) é BIOGÊNICO e, como no
 *    Programa Brasileiro GHG Protocol, é relatado à parte — não entra na soma.
 *  - Escopo tanque-à-roda, somente CO2 (CH4 e N2O não incluídos).
 *
 * Fontes:
 *  - Gasolina A: 2,269 kg CO2/L (média citada pelo Programa Brasileiro GHG
 *    Protocol / FGVces).
 *  - Diesel B0 (sem biodiesel): 2,63 kg CO2/L (Metodologia de emissões de GEE
 *    do Observatório Nacional de Transporte e Logística — ONTL/Infra S.A.).
 *  - Mistura E30/B15: Ministério de Minas e Energia (agosto de 2025).
 *  - Consumos (km/L) e ocupações: premissas do projeto, baseadas em valores
 *    típicos do PBE Veicular/Inmetro (carros) e de referências do setor (CNT)
 *    para veículos pesados. São ajustáveis.
 * ----------------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  /** Combustíveis comerciais brasileiros. */
  const fuels = {
    gasolinaC: {
      id: 'gasolinaC',
      label: 'Gasolina C (E30)',
      fossilBaseKgPerLitre: 2.269, // gasolina A pura
      fossilShare: 0.70, // 70% gasolina A + 30% etanol anidro (em volume)
      renewableLabel: 'etanol anidro',
      source: 'Gasolina A: 2,269 kg CO₂/L (Programa Brasileiro GHG Protocol/FGVces). Mistura E30: MME, ago/2025.'
    },
    dieselB: {
      id: 'dieselB',
      label: 'Diesel B (B15)',
      fossilBaseKgPerLitre: 2.63, // diesel B0 (fóssil puro)
      fossilShare: 0.85, // 85% diesel fóssil + 15% biodiesel (em volume)
      renewableLabel: 'biodiesel',
      source: 'Diesel B0: 2,63 kg CO₂/L (ONTL/Infra S.A.). Mistura B15: MME, ago/2025.'
    }
  };
  // CO2 fóssil por litro do combustível comercial (aproximação volumétrica).
  Object.values(fuels).forEach((f) => {
    f.fossilKgPerLitre = f.fossilBaseKgPerLitre * f.fossilShare;
    Object.freeze(f);
  });

  /**
   * Meios de transporte.
   * - basis "vehicle-km": o fator é do veículo inteiro; a emissão por pessoa
   *   depende da ocupação (carro e ônibus) ou da carga (caminhão).
   * - category "passenger" x "freight": unidades funcionais diferentes.
   */
  const transports = {
    bike: {
      id: 'bike',
      label: 'Bicicleta',
      category: 'passenger',
      basis: 'passenger-km',
      fuel: null,
      factor: 0,
      source: 'Emissão operacional direta nula (propulsão humana).',
      assumption: 'Não considera fabricação da bicicleta nem alimentação do ciclista (ciclo de vida).'
    },
    car: {
      id: 'car',
      label: 'Carro',
      category: 'passenger',
      basis: 'vehicle-km',
      fuel: 'gasolinaC',
      kmPerLitre: 13, // consumo rodoviário médio assumido com gasolina C
      capacity: 5, // ocupantes por veículo (inclui motorista)
      assumption: 'Carro flex abastecido com gasolina C, 13 km/L na estrada. A emissão do veículo é dividida entre os ocupantes; acima de 5 viajantes, mais de um carro é considerado.'
    },
    bus: {
      id: 'bus',
      label: 'Ônibus',
      category: 'passenger',
      basis: 'vehicle-km',
      fuel: 'dieselB',
      kmPerLitre: 3.0, // ônibus rodoviário
      capacity: 44, // poltronas
      defaultOccupancy: 30, // passageiros a bordo (≈ 68% de ocupação)
      assumption: 'Ônibus rodoviário a diesel B15, 3,0 km/L. A emissão do veículo é dividida pela ocupação (padrão: 30 de 44 poltronas, ajustável).'
    },
    truck: {
      id: 'truck',
      label: 'Caminhão',
      category: 'freight',
      basis: 'vehicle-km',
      fuel: 'dieselB',
      kmPerLitre: 3.0, // caminhão pesado, média nacional de referência
      defaultPayloadTonnes: 15,
      assumption: 'Caminhão pesado a diesel B15, 3,0 km/L. Veículo de CARGA: a unidade funcional é tonelada transportada, não passageiro.'
    }
  };
  // Deriva o fator de emissão (kg CO2 fóssil por km do veículo) a partir do combustível.
  Object.values(transports).forEach((t) => {
    if (t.fuel) {
      const fuel = fuels[t.fuel];
      t.factor = fuel.fossilKgPerLitre / t.kmPerLitre;
      t.source = fuel.label + ': ' + fuel.fossilKgPerLitre.toFixed(3).replace('.', ',') +
        ' kg CO₂ fóssil/L ÷ ' + String(t.kmPerLitre).replace('.', ',') + ' km/L. ' + fuel.source;
    }
    Object.freeze(t);
  });

  const CONFIG = Object.freeze({
    app: {
      name: 'CarbonTrack',
      version: '1.1.0',
      storageKey: 'carbontrack:history:v1',
      historyLimit: 20,
      locale: 'pt-BR',
      currency: 'BRL'
    },

    /** Unidade exibida: CO2 fóssil (o renovável é biogênico e fica fora). */
    emissionUnit: 'CO₂',

    fuels: Object.freeze(fuels),
    transports: Object.freeze(transports),

    /** Ordem de exibição dos cards/gráfico. */
    transportOrder: Object.freeze(['bike', 'car', 'bus', 'truck']),

    /** Valores padrão do formulário de premissas. */
    defaults: Object.freeze({
      travelers: 1,
      busOccupancy: transports.bus.defaultOccupancy,
      truckPayloadTonnes: transports.truck.defaultPayloadTonnes,
      selectedTransport: 'car'
    }),

    carbonCredit: Object.freeze({
      tonnesPerCredit: 1, // 1 crédito = 1 t CO2e
      // Valor ILUSTRATIVO e editável pelo usuário. Preços do mercado voluntário
      // variam muito conforme tipo de projeto, certificadora e safra (vintage).
      defaultPriceBRL: 50
    }),

    /** Limites de validação de entradas. */
    limits: Object.freeze({
      distanceMin: 1,
      distanceMax: 20000,
      travelersMin: 1,
      travelersMax: 100,
      busOccupancyMin: 1,
      busOccupancyMax: transports.bus.capacity,
      payloadMin: 0.5,
      payloadMax: 60,
      priceMin: 0,
      priceMax: 10000
    })
  });

  global.CarbonTrack = global.CarbonTrack || {};
  global.CarbonTrack.CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : globalThis);
