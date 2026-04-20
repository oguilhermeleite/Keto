// Hooks prontos pra consumir a API do Keto no frontend React
// Coloca esse arquivo em src/hooks/useKeto.js no teu front

import { useState, useEffect, useCallback } from 'react';

const KETO_API = import.meta.env.VITE_KETO_API || 'http://localhost:3001';

/**
 * Busca portfolio de um endereço
 * @example
 * const { data, loading, error, refetch } = usePortfolio('0x742d...');
 */
export function usePortfolio(address, chains = null) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchPortfolio = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    setError(null);
    try {
      const query = chains ? `?chains=${chains.join(',')}` : '';
      const res = await fetch(`${KETO_API}/api/portfolio/${address}${query}`);
      if (!res.ok) throw new Error((await res.json()).error || 'Erro ao buscar portfolio');
      setData(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [address, chains?.join(',')]);

  useEffect(() => { fetchPortfolio(); }, [fetchPortfolio]);
  return { data, loading, error, refetch: fetchPortfolio };
}

/**
 * Agrega múltiplas carteiras num só portfolio
 */
export function useMultiWallet(addresses = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    if (addresses.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.all(
        addresses.map(addr => fetch(`${KETO_API}/api/portfolio/${addr}`).then(r => r.json()))
      );
      let totalBRL = 0, totalUSD = 0;
      const allTokens = [], allNFTs = [];
      results.forEach(r => {
        if (r.summary) {
          totalBRL += r.summary.totalBRL || 0;
          totalUSD += r.summary.totalUSD || 0;
        }
        (r.tokens || []).forEach(t => allTokens.push({ ...t, walletAddress: r.address }));
        (r.nfts || []).forEach(n => allNFTs.push({ ...n, walletAddress: r.address }));
      });
      setData({
        summary: { totalBRL, totalUSD, tokenCount: allTokens.length, nftCount: allNFTs.length },
        tokens: allTokens.sort((a, b) => (b.valueBRL || 0) - (a.valueBRL || 0)),
        nfts: allNFTs,
        wallets: results,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [addresses.join(',')]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  return { data, loading, error, refetch: fetchAll };
}
