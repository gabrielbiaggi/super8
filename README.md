# Super8 🎰

Analisador probabilístico para Mines com motor matemático avançado e simulações Monte Carlo.

## 🎯 Funcionalidades

- **Motor Matemático**: Cálculo combinatório, Kelly Criterion, utilidade esperada
- **Simulação Monte Carlo**: 10.000 simulações por estratégia
- **Dashboard Vue 3**: Interface em tempo real com Inertia
- **Extensão Chrome**: Captura DOM read-only para stake.bet.br

## 🚀 Instalação Rápida

```bash
# Instalar dependências
composer install
npm install

# Build
npm run build
```

## ▶️ Executar

```bash
# Opção 1: Todos servidores de uma vez
composer dev

# Opção 2: Separadamente
php artisan serve          # Terminal 1
php artisan reverb:start   # Terminal 2
npm run dev                # Terminal 3
```

**Dashboard**: http://localhost:8000/mines

## 📁 Estrutura

```
super8/
├── app/Domain/Mines/
│   ├── Services/
│   │   ├── ProbabilityEngine.php    # Motor matemático
│   │   └── MonteCarloSimulator.php  # Simulações
│   ├── ValueObjects/
│   │   ├── GridState.php
│   │   ├── Probability.php
│   │   └── RiskMetrics.php
│   └── Events/
│       └── GameStateUpdated.php     # Broadcast
├── resources/js/
│   ├── Pages/Mines/Dashboard.vue    # UI principal
│   ├── Components/Mines/            # Componentes Vue
│   └── Composables/                 # Lógica reusável
├── browser-extension/               # Extensão Chrome
└── database/database.sqlite         # Banco local temporário
```

## 🔌 Extensão do Navegador (Chrome)

1. Acesse `chrome://extensions/`
2. Ative "Modo do desenvolvedor"
3. Clique em "Carregar sem compactação"
4. Selecione a pasta `browser-extension/`

**Sites suportados:**

- stake.bet.br (Brasil)
- stake.com (Internacional)

## 📊 Motor Matemático

| Função             | Descrição                    |
| ------------------ | ---------------------------- |
| `P(gem)`           | (25 - M - G) / (25 - G)      |
| Kelly Criterion    | Tamanho ótimo de aposta      |
| Utilidade Esperada | Von Neumann-Morgenstern      |
| Risco Acumulado    | Integral numérica (trapézio) |

## 🎮 Modo Simulação

1. Clique em **"Modo Simulação"** no dashboard
2. Selecione casas no grid virtual
3. Veja resultados Monte Carlo em tempo real
4. Analise EV antes de jogar

## ⚙️ Configuração

O banco SQLite está em `database/database.sqlite` - é temporário e local.

```env
# .env
APP_NAME="Super8"
DB_CONNECTION=sqlite
DB_DATABASE=database/database.sqlite
SESSION_DRIVER=file
CACHE_STORE=file
```

## 📄 Licença

MIT
