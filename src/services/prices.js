import { cached } from '../utils/cache.js';

const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';

/**
 * Busca preços em BRL e USD pra uma lista de coin IDs
 * Exemplo: getPrices(['bitcoin', 'ethereum', 'solana'])
 */
export async function getPrices(coinIds) {
  if (!coinIds || coinIds.length === 0) return {};
  
  const ids = coinIds.join(',');
  const cacheKey = `prices:${ids}`;
  
  return cached(cacheKey, 120, async () => { // 2min cache
    const url = `${COINGECKO_BASE}/simple/price?ids=${ids}&vs_currencies=brl,usd&include_24hr_change=true`;
    
    const headers = {};
    if (process.env.COINGECKO_API_KEY) {
      headers['x-cg-demo-api-key'] = process.env.COINGECKO_API_KEY;
    }
    
    const res = await fetch(url, { headers });
    if (!res.ok) throw new Error(`CoinGecko error: ${res.status}`);
    return res.json();
  });
}

/**
 * Mapeamento simbolo -> coingecko id (expandir conforme necessário)
 */
export const SYMBOL_TO_COINGECKO = {
  'ETH': 'ethereum',
  'BTC': 'bitcoin',
  'SOL': 'solana',
  'MATIC': 'matic-network',
  'USDC': 'usd-coin',
  'USDT': 'tether',
  'ARB': 'arbitrum',
  'OP': 'optimism',
  'AERO': 'aerodrome-finance',
  'LINK': 'chainlink',
  'UNI': 'uniswap',
  'AAVE': 'aave',
};

/**
 * Busca metadados (logo, nome completo) de um token
 */
export async function getTokenMetadata(coinId) {
  const cacheKey = `meta:${coinId}`;
  
  return cached(cacheKey, 86400, async () => { // 24h cache (metadata muda pouco)
    const url = `${COINGECKO_BASE}/coins/${coinId}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`;
    const res = await fetch(url);
    if (!res.ok) return null;
    
    const data = await res.json();
    return {
      id: data.id,
      symbol: data.symbol.toUpperCase(),
      name: data.name,
      logo: data.image?.small || data.image?.thumb,
    };
  });
}
