import { cached } from '../utils/cache.js';
import { getPrices, SYMBOL_TO_COINGECKO } from './prices.js';

// Mapeamento das chains EVM suportadas pelo Alchemy
const ALCHEMY_CHAINS = {
  ethereum: { subdomain: 'eth-mainnet', nativeSymbol: 'ETH', nativeCoinGecko: 'ethereum' },
  polygon: { subdomain: 'polygon-mainnet', nativeSymbol: 'MATIC', nativeCoinGecko: 'matic-network' },
  base: { subdomain: 'base-mainnet', nativeSymbol: 'ETH', nativeCoinGecko: 'ethereum' },
  arbitrum: { subdomain: 'arb-mainnet', nativeSymbol: 'ETH', nativeCoinGecko: 'ethereum' },
  optimism: { subdomain: 'opt-mainnet', nativeSymbol: 'ETH', nativeCoinGecko: 'ethereum' },
};

function alchemyUrl(chain) {
  const config = ALCHEMY_CHAINS[chain];
  if (!config) throw new Error(`Chain não suportada: ${chain}`);
  return `https://${config.subdomain}.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}`;
}

/**
 * Chamada JSON-RPC genérica ao Alchemy
 */
async function alchemyRpc(chain, method, params) {
  const res = await fetch(alchemyUrl(chain), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  
  if (!res.ok) throw new Error(`Alchemy ${method} error: ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(`Alchemy RPC error: ${data.error.message}`);
  return data.result;
}

/**
 * Busca saldo nativo (ETH, MATIC, etc) de um endereço
 */
async function getNativeBalance(chain, address) {
  const hex = await alchemyRpc(chain, 'eth_getBalance', [address, 'latest']);
  return parseInt(hex, 16) / 1e18; // wei -> ether
}

/**
 * Busca tokens ERC-20 de um endereço
 */
async function getTokenBalances(chain, address) {
  const result = await alchemyRpc(chain, 'alchemy_getTokenBalances', [address]);
  const balances = result.tokenBalances.filter(t => t.tokenBalance !== '0x0' && t.tokenBalance !== '0x');
  
  // Busca metadata em paralelo
  const enriched = await Promise.all(balances.map(async (token) => {
    try {
      const meta = await alchemyRpc(chain, 'alchemy_getTokenMetadata', [token.contractAddress]);
      const decimals = meta.decimals || 18;
      const amount = parseInt(token.tokenBalance, 16) / Math.pow(10, decimals);
      
      return {
        contract: token.contractAddress,
        symbol: meta.symbol,
        name: meta.name,
        logo: meta.logo,
        decimals,
        amount,
      };
    } catch (err) {
      return null;
    }
  }));
  
  return enriched.filter(t => t && t.amount > 0);
}

/**
 * Busca NFTs de um endereço (ERC-721 e ERC-1155)
 */
async function getNFTs(chain, address) {
  const config = ALCHEMY_CHAINS[chain];
  const url = `https://${config.subdomain}.g.alchemy.com/nft/v3/${process.env.ALCHEMY_API_KEY}/getNFTsForOwner?owner=${address}&withMetadata=true&pageSize=50`;
  
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Alchemy NFT error: ${res.status}`);
  const data = await res.json();
  
  return data.ownedNfts.map(nft => ({
    chain,
    contract: nft.contract?.address,
    tokenId: nft.tokenId,
    name: nft.name || `${nft.contract?.name || 'NFT'} #${nft.tokenId}`,
    collection: nft.contract?.name || 'Unknown',
    image: nft.image?.cachedUrl || nft.image?.originalUrl || nft.image?.thumbnailUrl,
    description: nft.description,
    floorPrice: nft.contract?.openSeaMetadata?.floorPrice || null,
  }));
}

/**
 * Retorna portfolio completo de uma chain EVM
 */
export async function getEVMPortfolio(chain, address) {
  const cacheKey = `evm:${chain}:${address}`;
  
  return cached(cacheKey, 300, async () => { // 5min cache
    const config = ALCHEMY_CHAINS[chain];
    
    // Busca tudo em paralelo
    const [nativeBalance, tokens, nfts] = await Promise.all([
      getNativeBalance(chain, address),
      getTokenBalances(chain, address),
      getNFTs(chain, address),
    ]);
    
    // Monta lista de coin IDs pra buscar preços
    const coinIds = new Set([config.nativeCoinGecko]);
    tokens.forEach(t => {
      const id = SYMBOL_TO_COINGECKO[t.symbol];
      if (id) coinIds.add(id);
    });
    
    const prices = await getPrices([...coinIds]);
    
    // Enriquece com preços
    const nativePrice = prices[config.nativeCoinGecko] || { brl: 0, usd: 0 };
    const nativeAsset = {
      chain,
      symbol: config.nativeSymbol,
      name: config.nativeSymbol,
      amount: nativeBalance,
      priceBRL: nativePrice.brl,
      priceUSD: nativePrice.usd,
      valueBRL: nativeBalance * nativePrice.brl,
      valueUSD: nativeBalance * nativePrice.usd,
      change24h: nativePrice.brl_24h_change || 0,
      isNative: true,
    };
    
    const enrichedTokens = tokens.map(t => {
      const coinId = SYMBOL_TO_COINGECKO[t.symbol];
      const price = coinId ? prices[coinId] : null;
      return {
        chain,
        contract: t.contract,
        symbol: t.symbol,
        name: t.name,
        logo: t.logo,
        amount: t.amount,
        priceBRL: price?.brl || 0,
        priceUSD: price?.usd || 0,
        valueBRL: (price?.brl || 0) * t.amount,
        valueUSD: (price?.usd || 0) * t.amount,
        change24h: price?.brl_24h_change || 0,
      };
    });
    
    return {
      chain,
      address,
      native: nativeAsset,
      tokens: enrichedTokens,
      nfts,
    };
  });
}
