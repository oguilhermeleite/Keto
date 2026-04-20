import React, { useState, useMemo } from 'react';
import { XAxis, YAxis, ResponsiveContainer, Tooltip, Area, AreaChart } from 'recharts';
import { Plus, Eye, EyeOff, ArrowUpRight, ArrowDownRight, Wallet, Image as ImageIcon, RefreshCw, ExternalLink } from 'lucide-react';

export default function PortfolioTracker() {
  const [hideBalance, setHideBalance] = useState(false);
  const [activeTab, setActiveTab] = useState('tokens');
  const [selectedChain, setSelectedChain] = useState('all');
  const [selectedNFT, setSelectedNFT] = useState(null);

  const portfolio = {
    totalBRL: 127843.52,
    change24h: 3.42,
    change24hValue: 4234.18,
    totalInvested: 98500.00,
    pnl: 29343.52,
    pnlPercent: 29.79,
  };

  const chains = [
    { id: 'all', name: 'Todas', color: '#a1a1aa' },
    { id: 'eth', name: 'Ethereum', color: '#627eea' },
    { id: 'btc', name: 'Bitcoin', color: '#f7931a' },
    { id: 'sol', name: 'Solana', color: '#9945ff' },
    { id: 'base', name: 'Base', color: '#0052ff' },
    { id: 'polygon', name: 'Polygon', color: '#8247e5' },
  ];

  // Logos reais via CoinGecko CDN
  const tokens = [
    { symbol: 'BTC', name: 'Bitcoin', chain: 'btc', amount: 0.0342, valueBRL: 13139.64, change: 2.14,
      logo: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png', color: '#f7931a' },
    { symbol: 'ETH', name: 'Ethereum', chain: 'eth', amount: 1.847, valueBRL: 34991.18, change: 4.21,
      logo: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png', color: '#627eea' },
    { symbol: 'SOL', name: 'Solana', chain: 'sol', amount: 42.3, valueBRL: 41454.00, change: 6.87,
      logo: 'https://assets.coingecko.com/coins/images/4128/small/solana.png', color: '#9945ff' },
    { symbol: 'USDC', name: 'USD Coin', chain: 'eth', amount: 2840, valueBRL: 15620.00, change: 0.02,
      logo: 'https://assets.coingecko.com/coins/images/6319/small/usdc.png', color: '#2775ca' },
    { symbol: 'MATIC', name: 'Polygon', chain: 'polygon', amount: 1240, valueBRL: 2653.60, change: -1.23,
      logo: 'https://assets.coingecko.com/coins/images/4713/small/polygon.png', color: '#8247e5' },
    { symbol: 'ARB', name: 'Arbitrum', chain: 'eth', amount: 890, valueBRL: 4289.80, change: 3.45,
      logo: 'https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg', color: '#28a0f0' },
    { symbol: 'AERO', name: 'Aerodrome', chain: 'base', amount: 4230, valueBRL: 15693.30, change: 8.12,
      logo: 'https://assets.coingecko.com/coins/images/31745/small/token.png', color: '#0052ff' },
  ];

  const nfts = [
    { name: 'Mad Lads', tokenId: '#4821', chain: 'sol', floor: 58.4, floorBRL: 57232,
      image: 'https://madlads.s3.us-west-2.amazonaws.com/images/4821.png', collection: 'Mad Lads' },
    { name: 'Pudgy Penguin', tokenId: '#8234', chain: 'eth', floor: 12.8, floorBRL: 242432,
      image: 'https://i.seadn.io/gae/yNi-XdGxsgQCPpqSio4o31ygAV6wURdIdInWRcFIl02GOWra6dBXn3rTELZEMrO5z2MS9Xrf84ZvC4b6B_MdBYEcP8a8K0w5BZxYiw?auto=format&w=1000', collection: 'Pudgy Penguins' },
    { name: 'DeGods', tokenId: '#1847', chain: 'sol', floor: 284, floorBRL: 278320,
      image: 'https://metadata.degods.com/g/1846-dead.png', collection: 'DeGods' },
  ];

  const aportes = [
    { date: '20 Abr', value: 1500, tx: '0x8a2f...3e41', chain: 'eth' },
    { date: '15 Abr', value: 2200, tx: '0x4b9c...8d22', chain: 'sol' },
    { date: '01 Abr', value: 1800, tx: '0x7e1a...9f08', chain: 'eth' },
    { date: '22 Mar', value: 1500, tx: 'bc1q...k4n2', chain: 'btc' },
    { date: '15 Mar', value: 2500, tx: '0x3d4e...7b12', chain: 'sol' },
  ];

  const chartData = [
    { date: 'Jan', value: 78200 }, { date: 'Fev', value: 82100 }, { date: 'Mar', value: 76800 },
    { date: 'Abr', value: 89400 }, { date: 'Mai', value: 94200 }, { date: 'Jun', value: 102800 },
    { date: 'Jul', value: 98900 }, { date: 'Ago', value: 108400 }, { date: 'Set', value: 115200 },
    { date: 'Out', value: 121800 }, { date: 'Nov', value: 124300 }, { date: 'Dez', value: 127843 },
  ];

  const filteredTokens = useMemo(() => {
    if (selectedChain === 'all') return tokens;
    return tokens.filter(t => t.chain === selectedChain);
  }, [selectedChain]);

  const formatBRL = (v) => hideBalance ? '••••••' : `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatAmount = (v) => hideBalance ? '••••' : v.toLocaleString('pt-BR', { maximumFractionDigits: 6 });

  const TokenLogo = ({ token, size = 40 }) => {
    const [error, setError] = useState(false);
    const chainColor = chains.find(c => c.id === token.chain)?.color;
    
    if (error || !token.logo) {
      return (
        <div className="relative" style={{ width: size, height: size }}>
          <div 
            className="rounded-full flex items-center justify-center font-semibold w-full h-full"
            style={{ background: `${token.color}20`, color: token.color, fontSize: size * 0.35 }}
          >
            {token.symbol.slice(0, 2)}
          </div>
          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-zinc-950" style={{ background: chainColor }} />
        </div>
      );
    }
    
    return (
      <div className="relative" style={{ width: size, height: size }}>
        <img 
          src={token.logo} 
          alt={token.symbol}
          className="rounded-full w-full h-full object-cover bg-zinc-800"
          onError={() => setError(true)}
        />
        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-zinc-950" style={{ background: chainColor }} />
      </div>
    );
  };

  const NFTImage = ({ nft }) => {
    const [error, setError] = useState(false);
    
    if (error) {
      return (
        <div className="w-full h-full bg-gradient-to-br from-zinc-800 to-zinc-900 flex flex-col items-center justify-center gap-2">
          <ImageIcon className="w-12 h-12 text-zinc-700" />
          <span className="text-xs text-zinc-600 mono">{nft.tokenId}</span>
        </div>
      );
    }
    
    return (
      <img 
        src={nft.image}
        alt={nft.name}
        className="w-full h-full object-cover"
        onError={() => setError(true)}
      />
    );
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100" style={{ fontFamily: "'Geist', -apple-system, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');
        * { font-family: 'Geist', sans-serif; }
        .mono { font-family: 'Geist Mono', monospace; }
        .glow-green { box-shadow: 0 0 40px rgba(34, 197, 94, 0.08); }
        .grain::before {
          content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 1;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E");
          opacity: 0.015;
        }
      `}</style>

      <div className="grain"></div>

      <header className="border-b border-zinc-900 backdrop-blur-xl bg-zinc-950/80 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
              <span className="text-sm font-bold text-zinc-950">K</span>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">keto</h1>
              <p className="text-[10px] text-zinc-500 mono uppercase tracking-widest">portfolio · beta</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-zinc-900 rounded-lg transition-colors">
              <RefreshCw className="w-4 h-4 text-zinc-400" />
            </button>
            <button onClick={() => setHideBalance(!hideBalance)} className="p-2 hover:bg-zinc-900 rounded-lg transition-colors">
              {hideBalance ? <EyeOff className="w-4 h-4 text-zinc-400" /> : <Eye className="w-4 h-4 text-zinc-400" />}
            </button>
            <button className="ml-2 px-3 py-1.5 bg-zinc-100 text-zinc-950 text-xs font-medium rounded-lg hover:bg-white transition-colors flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
              Wallet
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <section className="mb-12">
          <p className="text-xs text-zinc-500 uppercase tracking-widest mb-3">Patrimônio total</p>
          <div className="flex items-baseline gap-4 mb-2">
            <h2 className="text-6xl font-light tracking-tight mono">{formatBRL(portfolio.totalBRL)}</h2>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className={`flex items-center gap-1 ${portfolio.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {portfolio.change24h >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              <span className="mono">{formatBRL(Math.abs(portfolio.change24hValue))}</span>
              <span className="mono">({portfolio.change24h > 0 ? '+' : ''}{portfolio.change24h}%)</span>
            </span>
            <span className="text-zinc-600">24h</span>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">Total investido</p>
            <p className="text-2xl font-light mono">{formatBRL(portfolio.totalInvested)}</p>
          </div>
          <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-5">
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">Lucro / Prejuízo</p>
            <p className="text-2xl font-light mono text-emerald-400">+{formatBRL(portfolio.pnl)}</p>
          </div>
          <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-5 glow-green">
            <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">Retorno total</p>
            <p className="text-2xl font-light mono text-emerald-400">+{portfolio.pnlPercent}%</p>
          </div>
        </section>

        <section className="bg-zinc-900/40 border border-zinc-800/60 rounded-2xl p-6 mb-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-medium">Evolução do patrimônio</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Últimos 12 meses</p>
            </div>
            <div className="flex gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
              {['7D', '1M', '3M', '1A', 'TOTAL'].map((p) => (
                <button key={p} className={`px-3 py-1 text-xs rounded mono transition-colors ${p === '1A' ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke="#52525b" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' }}
                labelStyle={{ color: '#a1a1aa' }}
                formatter={(v) => [`R$ ${v.toLocaleString('pt-BR')}`, 'Patrimônio']}
              />
              <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2} fill="url(#colorValue)" />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {chains.map(chain => (
            <button
              key={chain.id}
              onClick={() => setSelectedChain(chain.id)}
              className={`px-4 py-1.5 text-xs rounded-full border transition-all whitespace-nowrap flex items-center gap-2 ${
                selectedChain === chain.id 
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100' 
                  : 'bg-transparent text-zinc-400 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              {chain.id !== 'all' && (
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: chain.color }} />
              )}
              {chain.name}
            </button>
          ))}
        </div>

        <div className="flex gap-6 border-b border-zinc-900 mb-6">
          {[
            { id: 'tokens', label: 'Tokens', count: filteredTokens.length },
            { id: 'nfts', label: 'NFTs', count: nfts.length },
            { id: 'aportes', label: 'Aportes', count: aportes.length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm transition-colors relative ${
                activeTab === tab.id ? 'text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {tab.label}
              <span className="ml-2 text-xs text-zinc-600 mono">{tab.count}</span>
              {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-px bg-emerald-400" />}
            </button>
          ))}
        </div>

        {activeTab === 'tokens' && (
          <div className="space-y-1">
            {filteredTokens.sort((a, b) => b.valueBRL - a.valueBRL).map((token) => (
              <div key={token.symbol} className="group flex items-center justify-between p-4 rounded-xl hover:bg-zinc-900/40 transition-colors cursor-pointer">
                <div className="flex items-center gap-4">
                  <TokenLogo token={token} size={40} />
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{token.name}</p>
                      <span className="text-[10px] text-zinc-600 uppercase mono tracking-wider">{token.chain}</span>
                    </div>
                    <p className="text-xs text-zinc-500 mono">{formatAmount(token.amount)} {token.symbol}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm mono">{formatBRL(token.valueBRL)}</p>
                  <p className={`text-xs mono ${token.change >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {token.change > 0 ? '+' : ''}{token.change}%
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'nfts' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {nfts.map((nft, i) => (
              <div 
                key={i} 
                onClick={() => setSelectedNFT(nft)}
                className="bg-zinc-900/40 border border-zinc-800/60 rounded-xl overflow-hidden hover:border-zinc-700 transition-all cursor-pointer group"
              >
                <div className="aspect-square overflow-hidden relative bg-zinc-900">
                  <NFTImage nft={nft} />
                  <div className="absolute top-2 right-2 px-2 py-0.5 text-[10px] uppercase tracking-wider rounded-full bg-zinc-950/80 backdrop-blur-sm border border-zinc-800 mono">
                    {nft.chain}
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs text-zinc-500 mb-0.5">{nft.collection}</p>
                  <p className="text-sm font-medium mb-3">{nft.name} {nft.tokenId}</p>
                  <div className="flex justify-between items-center pt-3 border-t border-zinc-800/60">
                    <span className="text-xs text-zinc-500 uppercase tracking-wider">Floor</span>
                    <span className="text-xs mono">{formatBRL(nft.floorBRL)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'aportes' && (
          <div className="space-y-1">
            <div className="bg-zinc-900/40 border border-zinc-800/60 rounded-xl p-4 mb-4">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Aportes detectados automaticamente</p>
              <p className="text-xs text-zinc-600">Transações de entrada nas suas carteiras são identificadas e somadas ao total investido.</p>
            </div>
            {aportes.map((ap, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-xl hover:bg-zinc-900/40 transition-colors cursor-pointer">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                    <ArrowDownRight className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Aporte detectado</p>
                    <p className="text-xs text-zinc-500 mono flex items-center gap-1.5">
                      {ap.tx} · {ap.chain.toUpperCase()}
                      <ExternalLink className="w-3 h-3" />
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm mono text-emerald-400">+{formatBRL(ap.value)}</p>
                  <p className="text-xs text-zinc-500">{ap.date}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {selectedNFT && (
        <div 
          className="fixed inset-0 bg-zinc-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedNFT(null)}
        >
          <div 
            className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-square">
              <NFTImage nft={selectedNFT} />
            </div>
            <div className="p-6">
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">{selectedNFT.collection}</p>
              <h3 className="text-xl font-medium mb-4">{selectedNFT.name} {selectedNFT.tokenId}</h3>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-zinc-800">
                <div>
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Rede</p>
                  <p className="text-sm mono uppercase">{selectedNFT.chain}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Floor</p>
                  <p className="text-sm mono">{formatBRL(selectedNFT.floorBRL)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
