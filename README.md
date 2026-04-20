# Keto

> Portfolio tracker cripto multi-chain. Read-only, seguro, em português.

Keto agrega todos os teus saldos de cripto em um só lugar — Bitcoin, Ethereum, Solana, Polygon, Base, Arbitrum e Optimism. Detecta aportes automaticamente, calcula PnL em BRL e mostra teus NFTs com as artes reais.

**Zero custódia. Zero risco.** Só endereço público, nunca private key.

---

## Stack

- **Backend**: Node.js + Express (este repositório)
- **Frontend**: React + Vite + Tailwind + Recharts
- **APIs**: Alchemy (EVM), Helius (Solana), Blockstream (Bitcoin), CoinGecko (preços)
- **Cache**: node-cache (5min TTL) → Redis/Upstash em produção

## Arquitetura

```
Frontend (Vercel)
    ↓ só endereço público
Backend Keto (Railway/Render)
    ↓ API keys protegidas + cache
Alchemy · Helius · Blockstream · CoinGecko
```

## Setup local

### 1. Instalar

```bash
git clone https://github.com/oguilhermeleite/keto.git
cd keto
npm install
```

### 2. Pegar as API keys (todas têm free tier)

| Serviço | URL | Free tier |
|---------|-----|-----------|
| Alchemy | https://dashboard.alchemy.com | 300M CU/mês |
| Helius  | https://dev.helius.xyz | 100k req/mês |
| CoinGecko (opcional) | https://www.coingecko.com/en/api | 30 calls/min |

### 3. Configurar .env

```bash
cp .env.example .env
# cola as keys no .env
```

### 4. Rodar

```bash
npm run dev    # modo watch
npm start      # produção
```

Servidor sobe em `http://localhost:3001`.

## Endpoints

### `GET /api/portfolio/:address`

Retorna portfolio completo agregado em todas as chains suportadas.

**Query opcional:** `?chains=ethereum,bitcoin,solana`

```bash
curl http://localhost:3001/api/portfolio/0x742d35Cc6634C0532925a3b844Bc9e7595f8fA6E
curl http://localhost:3001/api/portfolio/bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh
curl http://localhost:3001/api/portfolio/DYw8jCTfwHNRJhhmFcbXvVDTqWMEVFBX6ZKUmG5CNSKK
```

### `GET /api/aportes/:address`

Transações de entrada detectadas automaticamente.

### `GET /api/health`

Status dos serviços.

## Deploy

**Railway** ou **Render** — free tier cobre uso pessoal:

1. Push pro GitHub
2. Conectar no Railway/Render
3. Adicionar as env vars do `.env`
4. Atualizar `CORS_ORIGIN` com URL do front

## Segurança

- API keys ficam só no servidor
- Rate limit: 60 req/min por IP
- CORS restrito
- Read-only: nunca executa transações, nunca toca em private key
- Validação de formato de endereço antes de chamar APIs externas

## Roadmap

- [x] Saldos EVM (ETH, Polygon, Base, Arbitrum, Optimism)
- [x] Saldos Solana (SOL + SPL + NFTs)
- [x] Saldos Bitcoin
- [x] Preços em BRL + USD via CoinGecko
- [x] Cache in-memory
- [ ] Detecção de aportes EVM (`alchemy_getAssetTransfers`)
- [ ] Detecção de aportes Solana (Helius enhanced txs)
- [ ] PnL histórico usando preço no dia do aporte
- [ ] Ordinals / BRC-20 (Hiro API)
- [ ] Posições DeFi (LP, staking) via Zapper
- [ ] Webhooks pra cache invalidation em tempo real
- [ ] Redis (Upstash)

## Licença

MIT © 2026 oguilhermeleite
