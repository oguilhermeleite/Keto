import { cached } from '../utils/cache.js';
import { getPrices } from './prices.js';

const HELIUS_BASE = 'https://mainnet.helius-rpc.com';

async function heliusRpc(method, params) {
  const url = `${HELIUS_BASE}/?api-key=${process.env.HELIUS_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  
  if (!res.ok) throw new Error(`Helius error: ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(`Helius RPC: ${data.error.message}`);
  return data.result;
}

/**
 * Busca portfolio completo da Solana (SOL + SPL tokens + NFTs)
 * Helius retorna tudo junto via getAssetsByOwner
 */
export async function getSolanaPortfolio(address) {
  const cacheKey = `sol:${address}`;
  
  return cached(cacheKey, 300, async () => {
    // Busca todos os assets (tokens + NFTs)
    const assets = await heliusRpc('getAssetsByOwner', {
      ownerAddress: address,
      page: 1,
      limit: 1000,
      displayOptions: {
        showFungible: true,
        showNativeBalance: true,
      },
    });
    
    const nativeBalance = (assets.nativeBalance?.lamports || 0) / 1e9; // lamports -> SOL
    
    // Separa tokens fungíveis e NFTs
    const items = assets.items || [];
    const tokens = [];
    const nfts = [];
    
    for (const item of items) {
      if (item.interface === 'FungibleToken' || item.interface === 'FungibleAsset') {
        const info = item.token_info;
        if (!info || !info.balance) continue;
        
        const amount = info.balance / Math.pow(10, info.decimals || 0);
        if (amount === 0) continue;
        
        tokens.push({
          chain: 'solana',
          contract: item.id,
          symbol: info.symbol || item.content?.metadata?.symbol || 'UNKNOWN',
          name: item.content?.metadata?.name || 'Unknown Token',
          logo: item.content?.links?.image || item.content?.files?.[0]?.uri,
          amount,
          priceBRL: 0, // preenchido depois se tiver preço
          priceUSD: info.price_info?.price_per_token || 0,
          valueUSD: info.price_info?.total_price || 0,
        });
      } else {
        // NFT ou collectible
        const content = item.content;
        nfts.push({
          chain: 'solana',
          contract: item.id,
          tokenId: item.id,
          name: content?.metadata?.name || 'Unnamed NFT',
          collection: item.grouping?.find(g => g.group_key === 'collection')?.group_value || 'Unknown',
          image: content?.links?.image || content?.files?.[0]?.uri,
          description: content?.metadata?.description,
        });
      }
    }
    
    // Busca preço do SOL em BRL
    const prices = await getPrices(['solana']);
    const solPrice = prices.solana || { brl: 0, usd: 0 };
    
    const native = {
      chain: 'solana',
      symbol: 'SOL',
      name: 'Solana',
      amount: nativeBalance,
      priceBRL: solPrice.brl,
      priceUSD: solPrice.usd,
      valueBRL: nativeBalance * solPrice.brl,
      valueUSD: nativeBalance * solPrice.usd,
      change24h: solPrice.brl_24h_change || 0,
      isNative: true,
    };
    
    // Converte USD dos tokens pra BRL usando taxa do SOL
    const usdToBrl = solPrice.brl && solPrice.usd ? solPrice.brl / solPrice.usd : 5.5;
    tokens.forEach(t => {
      t.valueBRL = t.valueUSD * usdToBrl;
      t.priceBRL = t.priceUSD * usdToBrl;
    });
    
    return {
      chain: 'solana',
      address,
      native,
      tokens,
      nfts,
    };
  });
}
