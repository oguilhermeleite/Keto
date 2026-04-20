import express from 'express';
import { getEVMPortfolio } from '../services/alchemy.js';
import { getSolanaPortfolio } from '../services/helius.js';
import { getBitcoinPortfolio, getBitcoinTransactions } from '../services/bitcoin.js';

const router = express.Router();

// Valida endereço EVM
const isEVM = (addr) => /^0x[a-fA-F0-9]{40}$/.test(addr);
// Valida endereço Solana (base58, 32-44 chars)
const isSolana = (addr) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr);
// Valida endereço BTC (legacy, segwit, taproot)
const isBitcoin = (addr) => 
  /^(bc1[a-z0-9]{39,59}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/.test(addr);

/**
 * GET /api/portfolio/:address?chains=eth,btc,sol
 * Agrega portfolio de todas as chains especificadas
 */
router.get('/portfolio/:address', async (req, res) => {
  const { address } = req.params;
  const { chains } = req.query;
  const requestedChains = chains ? chains.split(',') : null;
  
  try {
    const tasks = [];
    
    // EVM: usa mesmo endereço em todas as chains EVM
    if (isEVM(address)) {
      const evmChains = ['ethereum', 'polygon', 'base', 'arbitrum', 'optimism'];
      const targets = requestedChains 
        ? evmChains.filter(c => requestedChains.includes(c))
        : evmChains;
      
      targets.forEach(chain => {
        tasks.push(
          getEVMPortfolio(chain, address)
            .catch(err => ({ chain, error: err.message }))
        );
      });
    }
    
    // Solana
    if (isSolana(address) && (!requestedChains || requestedChains.includes('solana'))) {
      tasks.push(
        getSolanaPortfolio(address)
          .catch(err => ({ chain: 'solana', error: err.message }))
      );
    }
    
    // Bitcoin
    if (isBitcoin(address) && (!requestedChains || requestedChains.includes('bitcoin'))) {
      tasks.push(
        getBitcoinPortfolio(address)
          .catch(err => ({ chain: 'bitcoin', error: err.message }))
      );
    }
    
    if (tasks.length === 0) {
      return res.status(400).json({ 
        error: 'Endereço inválido ou chain não suportada',
        address 
      });
    }
    
    const results = await Promise.all(tasks);
    const successful = results.filter(r => !r.error);
    const failed = results.filter(r => r.error);
    
    // Agrega totais
    let totalBRL = 0;
    let totalUSD = 0;
    const allTokens = [];
    const allNFTs = [];
    
    successful.forEach(chain => {
      if (chain.native) {
        totalBRL += chain.native.valueBRL || 0;
        totalUSD += chain.native.valueUSD || 0;
        allTokens.push(chain.native);
      }
      (chain.tokens || []).forEach(t => {
        totalBRL += t.valueBRL || 0;
        totalUSD += t.valueUSD || 0;
        allTokens.push(t);
      });
      (chain.nfts || []).forEach(n => allNFTs.push(n));
    });
    
    res.json({
      address,
      summary: {
        totalBRL,
        totalUSD,
        tokenCount: allTokens.length,
        nftCount: allNFTs.length,
      },
      tokens: allTokens.sort((a, b) => (b.valueBRL || 0) - (a.valueBRL || 0)),
      nfts: allNFTs,
      chains: successful,
      errors: failed,
      timestamp: new Date().toISOString(),
    });
    
  } catch (err) {
    console.error('Portfolio error:', err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/aportes/:address
 * Retorna transações de entrada detectadas como aportes
 */
router.get('/aportes/:address', async (req, res) => {
  const { address } = req.params;
  
  try {
    if (isBitcoin(address)) {
      const txs = await getBitcoinTransactions(address);
      return res.json({ address, chain: 'bitcoin', aportes: txs });
    }
    
    // TODO: implementar detecção de aportes EVM via Alchemy getAssetTransfers
    // TODO: implementar detecção de aportes Solana via Helius enhanced transactions
    
    res.json({ 
      address, 
      aportes: [],
      note: 'Detecção de aportes EVM/Solana em desenvolvimento' 
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/health
 */
router.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    services: {
      alchemy: !!process.env.ALCHEMY_API_KEY,
      helius: !!process.env.HELIUS_API_KEY,
    }
  });
});

export default router;
