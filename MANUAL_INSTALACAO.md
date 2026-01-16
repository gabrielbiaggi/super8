# Manual de Instalação: Extensão Super8

Este guia explica como instalar a extensão **Super8** no seu navegador (Google Chrome, Brave, Edge ou Opera) em modo de desenvolvedor.

> [!WARNING] > **Segurança**: Esta extensão opera em modo "Passivo". Ela **apenas lê** dados da tela ou rede para alimentar o Dashboard. Ela **não** realiza apostas automáticas sozinha para evitar banimentos.

## Passo 1: Preparar os Arquivos

Certifique-se de que a pasta `browser-extension` está atualizada.

1. No seu terminal, na pasta do projeto, rode:
   ```bash
   npm run build
   ```
   (Isso garante que os arquivos base estão prontos, embora a extensão use principalmente JS puro na pasta `browser-extension`).

## Passo 2: Carregar no Navegador

1. Abra o navegador (Chrome recomendado).
2. Na barra de endereços, digite: `chrome://extensions` e aperte Enter.
3. No canto superior direito, ative a chave **"Modo do desenvolvedor"** (Developer mode).
4. Clique no botão **"Carregar sem compactação"** (Load unpacked) que apareceu no canto superior esquerdo.
5. Navegue até a pasta do projeto `super8` e selecione a subpasta `browser-extension`.
   - **Caminho:** `/home/bill/projetos/novo/browser-extension` (ou onde você clonou o projeto)
6. A extensão "Super8 Safety" deve aparecer na lista.

## Passo 3: Fixar e Configurar

1. Clique no ícone de "Quebra-cabeça" (Extensões) na barra do navegador (ao lado da URL).
2. Clique no "Alfinete" ao lado do Super8 para fixá-la.
3. Clique no ícone do Super8.
4. Verifique se o **Status** está "Conectado" (O backend Laravel/Reverb precisa estar rodando).

## Passo 4: Teste Real (Mirroring)

1. Certifique-se que o sistema está rodando:
   - Terminal 1: `php artisan serve`
   - Terminal 2: `php artisan reverb:start`
   - Terminal 3: `npm run dev`
2. Abra o Dashboard em uma aba: `http://localhost:8000/mines`
3. Abra a Stake em outra aba: `https://stake.bet.br/cassino/jogo/mines`
4. A extensão detectará o jogo.
5. **Observação**: Se o ícone da extensão ficar "Verde" ou mostrar logs no console (`F12`), ela está lendo os dados. O Dashboard deve espelhar suas ações.

## Solução de Problemas

- **Erro de Conexão**: Verifique se `php artisan reverb:start` está rodando e se a porta 8080 está livre.
- **Jogo Hacksaw (Canvas)**: Se o Dashboard não atualizar os quadrados individualmente, é porque a proteção do Canvas está ativa. A extensão tentará ler via Rede (Network) mas depende da implementação atual.
