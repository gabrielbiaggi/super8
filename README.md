# Mines Probability Analyzer v2.0

Sistema avançado de análise probabilística em tempo real para o jogo Mines (Stake), integrando inteligência artificial, cálculos numéricos complexos e uma interface de dashboard reativa.

## 🚀 Visão Geral

O **Mines Analyzer** é uma ferramenta de engenharia de dados e teoria dos jogos projetada para mapear, simular e prever estados de jogo no Mines. Utiliza uma extensão de navegador para capturar o estado do DOM diretamente da plataforma, processa os dados via WebSocket (Laravel Reverb) e fornece insights matemáticos profundos e recomendações de IA (Perplexity) em um dashboard centralizado.

## 🛠️ Stack Tecnológica

- **Backend:** Laravel 11 (PHP 8.3+)
- **Frontend:** Vue 3 (Composition API), Inertia.js, Tailwind CSS
- **WebSocket:** Laravel Reverb (Real-time broadcasting)
- **Banco de Dados:** PostgreSQL
- **IA:** Perplexity API (Llama 3.1 Sonar Huge / Online Search)
- **Extensão:** JavaScript nativo (Manifest V3 para Chromium, V2 para Firefox)
- **Motor Matemático:** PHP (Cálculo Numérico, Processos Estocásticos, Monte Carlo)

## 🧠 Motor Matemático Avançado

Diferente de calculadoras simples, este sistema implementa conceitos de Cálculo 1-4 e Teoria dos Jogos:
- **Cálculo Numérico:** Uso de derivadas de 1ª e 2ª ordem para medir a aceleração do risco e concavidade da curva de probabilidade.
- **Integrais Definidas:** Cálculo do risco acumulado usando Quadratura de Gauss-Legendre.
- **Série de Taylor:** Previsão de risco para os próximos N movimentos com base no estado atual.
- **Simulação de Monte Carlo:** Execução de milhares de iterações em paralelo para determinar o Win Rate real de um cenário.
- **Gradiente Descendente:** Busca automática do ponto ótimo de cashout para maximizar o Expected Value (EV).
- **Critério de Kelly:** Cálculo da fração ideal da banca para aposta.

## 🏗️ Arquitetura do Sistema

```mermaid
flowchart TB
    subgraph Browsers [Navegadores Suportados]
        Chrome[Chrome]
        Brave[Brave]
        Comet[Comet Perplexity]
        Firefox[Firefox]
    end
    
    subgraph ExtLayer [Browser Extension]
        ContentScript[Content Script]
        ServiceWorker[Service Worker]
    end
    
    subgraph Backend [Laravel 11 Backend]
        Reverb[Laravel Reverb WS]
        PerplexityService[Perplexity AI Service]
        MathEngine[Math Engine Advanced]
        PostgresDB[(PostgreSQL)]
    end
    
    subgraph Dashboard [Vue 3 Dashboard]
        DOMClone[DOM Mirror]
        AIAnalysis[AI Analysis Panel]
        MathOverlay[Math Overlay]
        SimEngine[Monte Carlo Sim]
    end
    
    Browsers --> ExtLayer
    ContentScript -->|WebSocket| Reverb
    Reverb --> MathEngine
    MathEngine --> PerplexityService
    MathEngine --> PostgresDB
    Reverb -->|Broadcast| Dashboard
    PerplexityService -->|AI Insights| Dashboard
```

## 📋 Requisitos de Sistema

- **PHP:** 8.3 ou superior
- **Node.js:** 20.x ou superior
- **Banco de Dados:** PostgreSQL 15+
- **Composer:** Gerenciador de dependências PHP
- **API Key:** Acesso à API da Perplexity AI

## 🔧 Guia de Instalação (Rápido)

1. **Clone o repositório:**
   ```bash
   git clone [url-do-repo]
   cd mines-analyzer
   ```

2. **Instale as dependências:**
   ```bash
   composer install
   npm install
   ```

3. **Configure o ambiente:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   *Certifique-se de configurar as credenciais do PostgreSQL e a `PERPLEXITY_API_KEY` no seu `.env`.*

4. **Migrações:**
   ```bash
   php artisan migrate
   ```

5. **Inicie os serviços:**
   ```bash
   # Terminal 1: PHP Server
   php artisan serve --host=0.0.0.0 --port=8000

   # Terminal 2: WebSocket Server
   php artisan reverb:start --host=0.0.0.0 --port=8080

   # Terminal 3: Vite (Hot Reload)
   npm run dev
   ```

## 📂 Estrutura do Projeto

- `app/Domain/Mines/Services/`: Onde reside toda a inteligência matemática (NumericalCalculus, ProbabilityEngine).
- `app/Services/PerplexityService.php`: Integração com o motor de IA online.
- `browser-extension/src/`: Scripts de injeção e captura de dados da Stake.
- `resources/js/Pages/Mines/`: Interface do Dashboard Vue 3 com espelhamento do grid.
- `database/migrations/`: Estrutura de dados otimizada para análise histórica.

## ⚖️ Padrões Técnicos e Qualidade

Este projeto é desenvolvido seguindo os mais altos padrões de engenharia:
- **Clean Architecture & DDD-light:** Separação clara entre domínio, aplicação e infraestrutura.
- **SOLID:** Princípios aplicados rigorosamente para garantir manutenibilidade.
- **DRY (Don't Repeat Yourself):** Reutilização proativa de componentes e serviços.
- **Strict Types:** Uso obrigatório de `declare(strict_types=1)` em todos os arquivos PHP.

---
*Disclaimer: Este software foi desenvolvido estritamente para fins de pesquisa em matemática aplicada, teoria das probabilidades e demonstração técnica de engenharia de software.*

