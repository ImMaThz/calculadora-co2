# 🌿 CarbonTrack

> Calculadora de emissão de CO₂ para viagens, com fatores brasileiros: compare bicicleta, carro, ônibus e caminhão, veja qual emite menos e estime os créditos de carbono necessários para compensar.

**🔗 Versão publicada:** `[https://SEU-USUARIO.github.io/carbontrack/](https://htmlpreview.github.io/?https://github.com/ImMaThz/calculadora-co2/blob/main/index.html)` *(substitua após o primeiro deploy)*

![Status](https://img.shields.io/badge/status-est%C3%A1vel-16845B) ![HTML5](https://img.shields.io/badge/HTML5-semântico-123C32) ![JS](https://img.shields.io/badge/JavaScript-ES6%2B-123C32) ![Deps](https://img.shields.io/badge/depend%C3%AAncias-0-16845B)

---

## 🎯 Objetivo

Ajudar a pessoa a entender o impacto ambiental de uma viagem e comparar alternativas de transporte com **estimativas transparentes**: todos os fatores, fontes e premissas ficam visíveis na própria aplicação.

## ✨ Funcionalidades

- **Autocompletar de cidades** (21 cidades, foco em Sul e Sudeste), com busca sem acentos, navegação por teclado e indicação de “rota cadastrada”.
- **Inverter origem e destino** com um clique.
- **Consulta de distância** em base simulada (52 rotas) ou **distância manual** quando a rota não existe (ativada automaticamente).
- **Comparação de 4 meios** em cards: emissão em kg e toneladas, por passageiro e do veículo inteiro, com medidor visual.
- **Gráfico de barras** em HTML/CSS puro, animado e acessível.
- **Destaque automático** da opção de menor emissão e da melhor opção motorizada, com mensagem explicativa.
- **Fatores brasileiros**: gasolina C (E30) e diesel B15, separando CO₂ fóssil de biogênico.
- **Premissas configuráveis**: número de viajantes (o carro divide a emissão entre até 5 ocupantes), passageiros no ônibus e carga do caminhão.
- **Créditos de carbono**: toneladas, créditos (arredondados para cima), custo estimado e preço por crédito editável.
- **Histórico** dos últimos 20 cálculos no LocalStorage, com exclusão individual e limpeza com confirmação.
- **Responsivo** (o histórico vira cards no celular), **acessível** (ARIA combobox/radiogroup, foco visível, `prefers-reduced-motion`) e com **validação** de todas as entradas.

## 🛠️ Tecnologias

- HTML5 semântico
- CSS3 com variáveis (custom properties) e metodologia BEM
- JavaScript ES6+ puro (sem frameworks, sem bibliotecas, sem backend)
- GitHub Actions + GitHub Pages

## 📁 Estrutura

```
carbontrack/
├── index.html               # Estrutura semântica
├── README.md
├── css/
│   └── style.css            # Identidade visual e responsividade
├── js/
│   ├── config.js            # Fatores de emissão, premissas, preço do crédito, limites
│   ├── routes.js            # Cidades, rotas simuladas e getDistance()
│   ├── calculator.js        # Cálculos puros (sem DOM)
│   ├── ui.js                # Renderização e componentes visuais
│   └── app.js               # Estado, eventos, integração e LocalStorage
└── .github/workflows/
    └── deploy.yml           # Deploy automático no GitHub Pages
```

### Como os arquivos se comunicam

```
config.js ──► routes.js ──► calculator.js ──► ui.js ──► app.js
 (dados)      (distância)    (números)        (DOM)     (orquestra)
```

Os scripts são carregados nessa ordem com `defer` e se registram no namespace global `window.CarbonTrack` (`CONFIG`, `Routes`, `Calculator`, `UI`, `App`). Foram usados scripts clássicos em vez de ES Modules para que o projeto funcione também ao abrir o `index.html` diretamente (`file://`), sem servidor.

Fluxo de um cálculo: o usuário escolhe as cidades → `app.js` chama `Routes.getDistance()` → no envio, valida as entradas → `Calculator.calculateAll()` → `UI.showResults()` → `Calculator.calculateCredits()` → `UI.renderCredits()` → registro salvo no LocalStorage.

## 🧮 Metodologia de cálculo (base brasileira)

**Emissão (kg CO₂) = Distância (km) × Fator de emissão**

O fator de cada veículo é derivado do combustível vendido no Brasil, como no Programa Brasileiro GHG Protocol:

**Fator (kg CO₂/km) = CO₂ fóssil por litro do combustível ÷ consumo do veículo (km/L)**

### Combustíveis

| Combustível | Composição | CO₂ fóssil por litro |
|---|---|---|
| Gasolina C (E30) | 70% gasolina A + 30% etanol anidro | 2,269 × 0,70 = **1,588 kg/L** |
| Diesel B (B15) | 85% diesel fóssil + 15% biodiesel | 2,63 × 0,85 = **2,236 kg/L** |

O CO₂ do etanol e do biodiesel é **biogênico** (o carbono foi absorvido pela planta) e, como no GHG Protocol, é relatado à parte — por isso só a parcela fóssil entra na soma.

### Fatores por meio de transporte

| Transporte | Combustível | Consumo | Fator (kg CO₂/km do veículo) | Como é aplicado |
|---|---|---|---|---|
| Bicicleta | — | — | 0 | Emissão operacional direta nula |
| Carro | Gasolina C | 13 km/L | **0,1222** | Dividido entre ocupantes; nº de carros = ⌈viajantes ÷ 5⌉ |
| Ônibus rodoviário | Diesel B15 | 3,0 km/L | **0,7452** | Dividido pelos passageiros a bordo (padrão 30 de 44, ajustável) |
| Caminhão pesado | Diesel B15 | 3,0 km/L | **0,7452** | Viagem do veículo de carga e emissão por tonelada (carga ajustável) |

**Exemplo — Curitiba → São Paulo (408 km, 1 viajante):**
- Carro: 408 × 0,1222 = **49,85 kg**
- Ônibus: 408 × 0,7452 ÷ 30 = **10,13 kg** por passageiro
- Caminhão: 408 × 0,7452 = **304,03 kg** (≈ 20,3 kg por tonelada com 15 t)

**Créditos:** 1 crédito = 1 t CO₂e. Créditos = ⌈emissão (kg) ÷ 1000⌉; custo = créditos × preço. Também é exibido o valor proporcional (sem arredondar).

### Fontes

- **Gasolina A — 2,269 kg CO₂/L:** valor médio citado pelo Programa Brasileiro GHG Protocol (FGVces). https://eaesp.fgv.br/centros/centro-estudos-sustentabilidade/projetos/programa-brasileiro-ghg-protocol
- **Diesel B0 — 2,63 kg CO₂/L:** Metodologia de Emissões de GEE do Observatório Nacional de Transporte e Logística (ONTL/Infra S.A.). https://ontl.infrasa.gov.br/wp-content/uploads/2021/03/Metodologia-Emissoes_GEE.pdf
- **Misturas E30 e B15 (vigentes desde 01/08/2025):** Ministério de Minas e Energia. https://www.gov.br/mme/pt-br/assuntos/noticias/e30-e-b15-entram-em-vigor-em-todo-o-brasil
- **Consumos e ocupações:** premissas do projeto. Carros: valor médio de estrada coerente com o PBE Veicular (Inmetro), onde compactos ficam em ~13–17 km/L com gasolina. Pesados: referência de ~3 km/L para frotas a diesel. Todos ficam em `js/config.js` e podem ser ajustados.

Todos os parâmetros ficam somente em `js/config.js`; a tabela de metodologia da página é gerada automaticamente a partir dele.

## ⚠️ Premissas e limitações

- São **estimativas**, não medições. O consumo real depende do modelo, da manutenção, do relevo, da velocidade e da lotação.
- **Somente CO₂ fóssil, tanque-à-roda.** CH₄ e N₂O (pequenos no transporte) e as emissões de produção do combustível, de fabricação dos veículos e da infraestrutura não estão incluídos.
- A divisão fóssil/renovável é **volumétrica** (aproximação: o etanol tem densidade e poder calorífico diferentes da gasolina).
- **Carros a etanol hidratado não são modelados:** no escapamento o CO₂ seria quase todo biogênico, o que faria o carro parecer “emissão zero”. Uma comparação justa exige análise do poço à roda (melhoria futura).
- As **distâncias são simuladas** e aproximadas, não vêm de navegação em tempo real.
- O **caminhão** é transporte de carga (unidade funcional: tonelada), por isso não entra na disputa de “menor emissão” com os meios de passageiros.
- O **preço do crédito** é ilustrativo (R$ 50 padrão) e editável. A estimativa **não representa compra de créditos nem garante compensação**.

## ▶️ Como executar localmente

1. Baixe ou clone o repositório.
2. Abra o `index.html` no navegador (duplo clique já funciona).
3. *(Opcional)* Para simular o ambiente publicado, rode um servidor local na pasta:
   - VS Code: extensão **Live Server** → “Open with Live Server”; ou
   - `npx serve .` / `python -m http.server 8080` e acesse `http://localhost:8080`.

### Roteiro de testes manuais

1. Digite “curi” em Origem → aparece “Curitiba PR”; use ↓ e Enter.
2. Escolha “São Paulo” em Destino → status “Rota cadastrada: 408 km”.
3. Clique em ⇄ → as cidades se invertem e a distância é mantida.
4. Escolha Pelotas → Vitória → a distância manual é ativada; informe 1800 km.
5. Calcule Curitiba → São Paulo → confira os valores do exemplo acima (49,85 / 10,13 / 304,03 kg), o gráfico e o destaque da bicicleta.
6. Clique no card “Caminhão” e altere o preço do crédito → a compensação é recalculada.
7. Recarregue a página (F5) → o histórico continua lá.
8. Teste no modo dispositivo do DevTools (F12 → Ctrl+Shift+M) e confira o console sem erros.

## 🚀 Publicar no GitHub Pages

1. Crie um repositório (ex.: `carbontrack`) e envie **o conteúdo da pasta** para a raiz da branch `main`:
   ```bash
   git init
   git add .
   git commit -m "CarbonTrack: versão inicial"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/carbontrack.git
   git push -u origin main
   ```
2. No GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. O workflow `deploy.yml` roda a cada push na `main` (ou manualmente em **Actions → Deploy no GitHub Pages → Run workflow**).
4. O link aparece no resumo do workflow e em Settings → Pages. Atualize o link no topo deste README.

## 🖼️ Prints da aplicação

| Desktop | Celular |
|---|---|
| ![Tela desktop](docs/desktop.png) | ![Tela celular](docs/mobile.png) |

*(Crie a pasta `docs/` e adicione suas capturas com esses nomes.)*

## 🔭 Próximos passos

- Trocar `Routes.getDistance()` por uma API de mapas (a função já é assíncrona e retorna `{ found, km, source }`).
- Opção de combustível do carro (gasolina C × etanol) com análise do poço à roda.
- Adicionar avião, metrô e carro elétrico em `config.js`.
- Exportar o histórico em CSV.

---

Desenvolvido por **Matheus Candido** · Projeto de portfólio · Estimativas para fins educativos.
