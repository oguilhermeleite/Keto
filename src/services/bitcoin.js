import { cached } from '../utils/cache.js';
import { getPrices } from './prices.js';

const BLOCKSTREAM_BASE = 'https://blockstream.info/api';

/**
 * Busca saldo de um endereço Bitcoin
 * Suporta legacy (1...), segwit (bc1q...), taproot (bc1p...)
 */
export async function getBitcoinPortfolio(address) {
  const cacheKey = `btc:${address}`;
  
  return cached(cacheKey, 300, async () => {
    const res = await fetch(`${BLOCKSTREAM_BASE}/address/${address}`);
    if (!res.ok) throw new Error(`Blockstream error: ${res.status}`);
    const data = await res.json();
    
    // Saldo em satoshis
    const funded = data.chain_stats.funded_txo_sum;
    const spent = data.chain_stats.spent_txo_sum;
    const balanceSats = funded - spent;
    const balanceBTC = balanceSats / 1e8;
    
    const prices = await getPrices(['bitcoin']);
    const btcPrice = prices.bitcoin || { brl: 0, usd: 0 };
    
    const native = {
      chain: 'bitcoin',
      symbol: 'BTC',
      name: 'Bitcoin',
      amount: balanceBTC,
      priceBRL: btcPrice.brl,
      priceUSD: btcPrice.usd,
      valueBRL: balanceBTC * btcPrice.brl,
      valueUSD: balanceBTC * btcPrice.usd,
      change24h: btcPrice.brl_24h_change || 0,
      isNative: true,
    };
    
    return {
      chain: 'bitcoin',
      address,
      native,
      tokens: [], // BRC-20 / Runes precisariam de API separada (Hiro)
      nfts: [], // Ordinals idem
      txCount: data.chain_stats.tx_count,
    };
  });
}

/**
 * Busca histórico de transações pra detectar aportes
 */
export async function getBitcoinTransactions(address, limit = 25) {
  const cacheKey = `btc:txs:${address}`;
  
  return cached(cacheKey, 600, async () => {
    const res = await fetch(`${BLOCKSTREAM_BASE}/address/${address}/txs`);
    if (!res.ok) throw new Error(`Blockstream txs error: ${res.status}`);
    const txs = await res.json();
    
    // Filtra apenas transações de entrada (aportes potenciais)
    return txs.slice(0, limit).map(tx => {
      const inputFromAddress = tx.vin.some(v => v.prevout?.scriptpubkey_address === address);
      const outputsToAddress = tx.vout.filter(v => v.scriptpubkey_address === address);
      const isIncoming = !inputFromAddress && outputsToAddress.length > 0;
      
      const valueSats = outputsToAddress.reduce((sum, v) => sum + v.value, 0);
      
      return {
        txid: tx.txid,
        blockTime: tx.status.block_time,
        amount: valueSats / 1e8,
        type: isIncoming ? 'deposit' : 'withdraw',
      };
    }).filter(tx => tx.type === 'deposit');
  });
}
