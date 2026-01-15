# Relatório de Análise Técnica: Mines na Stake.bet.br

## Descoberta Crítica

Ao analisar o DOM da página `https://stake.bet.br/cassino/jogo/mines` (em 15/01/2026), descobrimos que a versão do jogo carregada por padrão para o seu IP/Região não é a versão "Originals" (feita em HTML/DOM), mas sim uma versão licenciada da provedora **Hacksaw Gaming**.

## Implicações Técnicas

### 1. Renderização via Canvas

O jogo é renderizado dentro de um elemento `<canvas id="webgl">`.

- **O que isso significa:** Não existem elementos HTML (`<div>`, `<button>`) para cada quadrado do jogo. O navegador vê apenas uma "imagem" única que muda 60 vezes por segundo.
- **Limitação:** A extensão não pode "ver" onde estão as bombas ou diamantes inspecionando o código da página (DOM Scraping), pois essa informação está desenhada pixels dentro do canvas.

### 2. Estratégia Híbrida Implementada

Atualizei o `content.js` para lidar com essa realidade:

#### Modo A: Hacksaw Gaming (Canvas) - Ativo

- **Detecção:** Encontra o elemento `canvas#webgl`.
- **Capacidade:**
  - Lê a **Quantidade de Minas** (botões externos ao canvas).
  - Lê (potencialmente) o **Saldo/Lucro**.
  - **NÃO** lê o estado individual de cada quadrado.
- **Solução:** Este modo depende 100% da interceptação de tráfego de rede (WebSocket) que seu backend Reverb/Laravel deve tratar. A extensão serve apenas como "observer" auxiliar.

#### Modo B: Stake Originals (DOM) - Passivo

- **Detecção:** Procura por `[data-test="mines-grid"]`.
- **Capacidade:** Leitura total do estado de cada quadrado.
- **Como ativar:** Tente buscar especificamente por "Stake Originals" no site, embora redirecionamentos geo-localizados possam forçar a versão Hacksaw.

## Recomendação

Foque no aprimoramento da lógica de backend (`ProbabilityEngine`) baseada em estatística pura ou interceptação de rede, pois a leitura visual direta é inviável na versão Canvas sem tecnologias complexas de OCR (reconhecimento de imagem) em tempo real.
