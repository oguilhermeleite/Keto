import NodeCache from 'node-cache';

// Cache com TTL padrão de 5 minutos
// Em produção trocar por Redis (Upstash free tier)
export const cache = new NodeCache({ 
  stdTTL: 300,
  checkperiod: 60,
  useClones: false 
});

// Helper pra cachear qualquer função async
export async function cached(key, ttl, fn) {
  const hit = cache.get(key);
  if (hit !== undefined) {
    return hit;
  }
  
  const value = await fn();
  cache.set(key, value, ttl);
  return value;
}
