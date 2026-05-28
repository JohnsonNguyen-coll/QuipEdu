import React, { useState, useEffect, useRef } from 'react';

function App() {
  const [activeTab, setActiveTab] = useState('overview');

  // WOTS+ State
  const [wotsSeed, setWotsSeed] = useState('quantum_secure_seed_123');
  const [wotsMessage, setWotsMessage] = useState('Hello Quip Network');
  const [wotsLogs, setWotsLogs] = useState([]);
  const [wotsChains, setWotsChains] = useState([]);
  const [isWotsGenerating, setIsWotsGenerating] = useState(false);
  const [isWotsSigning, setIsWotsSigning] = useState(false);
  const [wotsSignature, setWotsSignature] = useState(null);
  const [wotsStep, setWotsStep] = useState(0); // 0: input, 1: keys generated, 2: signed

  // Interlock State
  const [interlockStep, setInterlockStep] = useState(0); // 0: Idle, 1: Proposed, 2: Approved, 3: Claimed, 4: Cancelled, 5: Slashed
  const [interlockLogs, setInterlockLogs] = useState([
    'System: Waiting for parties to initialize atomic swap.'
  ]);
  const [aliceEthLocked, setAliceEthLocked] = useState(10);
  const [bobSolLocked, setBobSolLocked] = useState(500);

  // QPoW Mining State
  const [miningHardware, setMiningHardware] = useState('cpu'); // 'cpu', 'qpu'
  const [isMining, setIsMining] = useState(false);
  const [hashRate, setHashRate] = useState(0);
  const [blocksSolved, setBlocksSolved] = useState(0);
  const [quipEarned, setQuipEarned] = useState(0);
  const [miningStreak, setMiningStreak] = useState(1);
  const [miningLogs, setMiningLogs] = useState(['Miner offline. Select hardware parameters and click Start.']);
  const [quboGrid, setQuboGrid] = useState(Array(16).fill(0)); // 16-node Ising spins (-1 or +1)

  const miningInterval = useRef(null);
  const quboInterval = useRef(null);

  // 10-LEVEL GAME STATE
  const [gameLevel, setGameLevel] = useState(0); // 0: Idle, 1-10: Playing levels, 11: Victory
  const [gameScore, setGameScore] = useState(0);
  const [gameFeedback, setGameFeedback] = useState('');
  
  // Level-specific dynamic variables
  const [l1TargetHex, setL1TargetHex] = useState('E'); 
  const [l2TargetIndex, setL2TargetIndex] = useState(4); 
  const [l7Spins, setL7Spins] = useState([1, -1, -1, 1]);
  const [l8Spins, setL8Spins] = useState([-1, 1, 1, -1]);

  // Simple string-to-hash helper
  const pseudoHash = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  };

  // Generate WOTS+ Keys
  const handleWotsGenerate = () => {
    setIsWotsGenerating(true);
    setWotsStep(0);
    setWotsSignature(null);
    setWotsLogs(['[System] Initializing WOTS+ Winternitz parameters (w=16, len=8)...']);

    setTimeout(() => {
      const logs = [];
      const chains = [];
      for (let i = 0; i < 8; i++) {
        const privKey = pseudoHash(`${wotsSeed}_priv_${i}`);
        let currentHash = privKey;
        const chainHashes = [currentHash];
        
        for (let step = 1; step <= 15; step++) {
          currentHash = pseudoHash(currentHash + `_step_${step}`);
          chainHashes.push(currentHash);
        }
        
        chains.push({
          index: i,
          privKey,
          pubKey: currentHash,
          hashes: chainHashes
        });
        
        logs.push(`[Chain ${i}] Generated Private Key component: ${privKey.substring(0,8)}... -> Public Key component (after 15 hashes): ${currentHash.substring(0,8)}...`);
      }
      
      setWotsChains(chains);
      setWotsLogs((prev) => [...prev, ...logs, '[System] Key pair generated! The WOTS+ Public Key is an aggregate Merkle root of these chains. Ready for signing.']);
      setIsWotsGenerating(false);
      setWotsStep(1);
    }, 1000);
  };

  // Sign message using WOTS+
  const handleWotsSign = () => {
    if (wotsChains.length === 0) return;
    setIsWotsSigning(true);
    setWotsLogs((prev) => [...prev, `[System] Signing message intent: "${wotsMessage}"`]);

    setTimeout(() => {
      const msgHash = pseudoHash(wotsMessage);
      const digits = msgHash.substring(0, 8).split('').map(char => parseInt(char, 16));
      
      const sigValues = [];
      const logs = [];
      
      const signedChains = wotsChains.map((chain, idx) => {
        const digit = digits[idx];
        const signedHash = chain.hashes[digit];
        sigValues.push(signedHash);
        logs.push(`[Chain ${idx}] Digest nibble: ${digit.toString(16).toUpperCase()} (${digit} iterations). Exposing Signature Node: ${signedHash.substring(0, 8)}...`);
        return {
          ...chain,
          signedIndex: digit
        };
      });

      setWotsChains(signedChains);
      setWotsSignature(pseudoHash(sigValues.join('')));
      setWotsLogs((prev) => [
        ...prev,
        ...logs,
        `[System] Signed successfully! Combined signature hash: ${pseudoHash(sigValues.join(''))}`,
        `[System] Verification note: The validator takes each signature node and hashes it the remaining (15 - digit) times to reconstruct the target public key.`
      ]);
      setIsWotsSigning(false);
      setWotsStep(2);
    }, 1200);
  };

  // Interlock Step Actions
  const handleInterlockNext = () => {
    if (interlockStep === 0) {
      setInterlockStep(1);
      setInterlockLogs([
        'System: Alice locks 10 ETH inside the Ethereum Vault. State: PROPOSED.',
        'System: Bob locks 500 SOL inside the Solana Vault. State: PROPOSED.',
        'System: Timeout timer initialized (2 minutes remaining).'
      ]);
    } else if (interlockStep === 1) {
      setInterlockStep(2);
      setInterlockLogs((prev) => [
        ...prev,
        'System: Alice & Bob verify deposit parity on host chains.',
        'System: Alice and Bob commit their rolling WOTS+ public keys. State: APPROVED.',
        'System: Escrows active and lockup period initiated. Default is slashable.'
      ]);
    } else if (interlockStep === 2) {
      setInterlockStep(3);
      setInterlockLogs((prev) => [
        ...prev,
        'System: Alice reveals her post-quantum signature key to release 500 SOL on Solana.',
        'System: Bob detects Alice\'s signature key on the public Solana transaction ledger.',
        'System: Bob submits Alice\'s key to Ethereum Vault to claim 10 ETH.',
        'System: Swap completed successfully! State: CLAIMED.'
      ]);
    }
  };

  const handleInterlockCancel = () => {
    setInterlockStep(4);
    setInterlockLogs((prev) => [
      ...prev,
      'System: Proposal timeout exceeded with no matching response.',
      'System: Safe refund triggered. Escrows returned funds to Alice & Bob.',
      'System: State: CANCELLED. All assets reclaimed.'
    ]);
  };

  const handleInterlockSlash = () => {
    setInterlockStep(5);
    setInterlockLogs((prev) => [
      ...prev,
      'System: Bob failed to claim before timelock expiry.',
      'System: Alice initiated slashing penalty on Bob\'s delinquent deposit.',
      'System: Bob\'s collateral was slashed and routed to the treasury pool.',
      'System: State: SLASHED. Delinquent party penalized.'
    ]);
  };

  const resetInterlock = () => {
    setInterlockStep(0);
    setInterlockLogs(['System: Waiting for parties to initialize atomic swap.']);
  };

  // QPoW Mining Loop
  useEffect(() => {
    if (isMining) {
      miningInterval.current = setInterval(() => {
        const solved = Math.random() > (miningHardware === 'qpu' ? 0.25 : 0.85);
        if (solved) {
          setBlocksSolved(prev => prev + 1);
          setQuipEarned(prev => prev + (25 * miningStreak));
          setMiningStreak(prev => Math.min(prev + 1, 5));
          
          const blockHeight = 10842 + Math.floor(Math.random() * 20);
          setMiningLogs(prev => [
            `[Block #${blockHeight}] SUCCESS! Block mined. Streak multiplier: ${miningStreak}x`,
            `[Block #${blockHeight}] Solved QUBO mapping to ground-state Ising Hamiltonian.`,
            `[Block #${blockHeight}] Reward: +${25 * miningStreak} QUIP added to wallet.`,
            ...prev.slice(0, 10)
          ]);
        } else {
          setMiningLogs(prev => [
            `[System] Mining... Resolving Ising spin system (Difficulty: ${miningHardware === 'qpu' ? '12.4M' : '1.2M'})`,
            ...prev.slice(0, 5)
          ]);
        }
      }, 1000);

      quboInterval.current = setInterval(() => {
        setQuboGrid(prev => prev.map(() => (Math.random() > 0.5 ? 1 : -1)));
      }, 200);
    } else {
      clearInterval(miningInterval.current);
      clearInterval(quboInterval.current);
      setHashRate(0);
      setMiningStreak(1);
    }

    return () => {
      clearInterval(miningInterval.current);
      clearInterval(quboInterval.current);
    };
  }, [isMining, miningHardware, miningStreak]);

  // Adjust hashrate visually
  useEffect(() => {
    if (isMining) {
      const base = miningHardware === 'qpu' ? 12000000 : 1500;
      const variation = Math.random() * (base * 0.1);
      setHashRate(Math.floor(base + variation));
    }
  }, [isMining, miningHardware, blocksSolved]);

  const toggleMining = () => {
    setIsMining(!isMining);
    if (!isMining) {
      setMiningLogs([
        `[System] Spinning up solver on ${miningHardware.toUpperCase()} hardware...`,
        `[System] Resolving optimization graph for Quadratic Unconstrained Binary Optimization.`,
        ...miningLogs.slice(0, 5)
      ]);
    } else {
      setMiningLogs(['Miner paused.', ...miningLogs.slice(0, 5)]);
    }
  };

  // --- 10-LEVEL GAME CAMPAIGN CONTROLLERS ---
  const startGame = () => {
    setGameScore(0);
    setGameLevel(1);
    setGameFeedback('');
    setL1TargetHex('D');
  };

  const nextLevel = () => {
    setGameFeedback('');
    setGameLevel(prev => prev + 1);
  };

  // Handle answers for all levels
  const submitAnswer = (answer) => {
    let isCorrect = false;
    let message = '';
    let reward = 50;

    switch (gameLevel) {
      case 1: // WOTS+ Base-16 Hashing Iterations
        const targetDecimal = parseInt(l1TargetHex, 16);
        isCorrect = answer === targetDecimal;
        message = isCorrect 
          ? `Correct! The hex nibble "${l1TargetHex}" corresponds to ${targetDecimal} in decimal, requiring exactly ${targetDecimal} hash iterations in WOTS+.`
          : `Incorrect. Hex digit "${l1TargetHex}" equals ${targetDecimal}. Hashing ${answer} times corresponds to "${answer.toString(16).toUpperCase()}".`;
        break;
      
      case 2: // WOTS+ Verification math
        // Validator hashes the remaining (15 - target) times. Let target index be 4.
        // Public key is reached at 15. Remaining hashes = 15 - 4 = 11.
        isCorrect = answer === (15 - l2TargetIndex);
        message = isCorrect
          ? `Correct! Since the signature node was hashed ${l2TargetIndex} times, the validator must run it through the hash function the remaining ${15 - l2TargetIndex} times to reach the public key.`
          : `Incorrect. The signature node represents hash index ${l2TargetIndex}. To verify, we must reach step 15, which takes exactly 15 - ${l2TargetIndex} = ${15 - l2TargetIndex} more hashes.`;
        break;

      case 3: // Interlock Propose step identification
        isCorrect = answer === 'A';
        message = isCorrect
          ? 'Correct! The Propose stage locks assets inside independent, secure escrows on both target chains.'
          : 'Incorrect. Re-deposits or publishing keys occur in later steps.';
        break;

      case 4: // Interlock Approve step identification
        isCorrect = answer === 'C';
        message = isCorrect
          ? 'Correct! During Approval, public keys are exchanged and timelocks are initiated on-chain.'
          : 'Incorrect. Claiming or proposing occur in separate stages.';
        break;

      case 5: // Interlock Claim step identification
        isCorrect = answer === 'B';
        message = isCorrect
          ? 'Correct! Alice revealing her secret on Solana automatically discloses it to Bob so he can claim on Ethereum.'
          : 'Incorrect. That describes proposal or cancellation actions.';
        break;

      case 6: // Slashing conditions
        isCorrect = answer === 'C';
        message = isCorrect
          ? 'Correct! If one party defaults after Approval, the slashable timeout allows the counterparty to claim the delinquent stake.'
          : 'Incorrect. If they cancel before Approval, they are refunded cleanly.';
        break;

      case 7: // QPoW Ising Grid Level 1 (2x2)
        // Handled via toggle spin, but trigger answer check here
        break;

      case 8: // QPoW Ising Grid Level 2 (2x2)
        // Handled via toggle spin
        break;

      case 9: // Tokenomics loop
        isCorrect = answer === 'B';
        message = isCorrect
          ? 'Correct! Transaction fees in QUIP are used to purchase stablecoins and lock liquidity into automated pools (LP).'
          : 'Incorrect. Block rewards are minted, not transaction fees.';
        break;

      case 10: // Canary Nodes function
        isCorrect = answer === 'A';
        message = isCorrect
          ? 'Correct! Canary Nodes monitor host chain states to protect against reorganizations and attest block integrity.'
          : 'Incorrect. Miners solve optimization models; validators aggregate transactions.';
        break;
    }

    if (isCorrect) {
      setGameScore(prev => prev + reward);
      setGameFeedback(message);
      setTimeout(() => {
        nextLevel();
      }, 2500);
    } else {
      setGameFeedback(message);
    }
  };

  const toggleL7Spin = (index) => {
    const updated = [...l7Spins];
    updated[index] = updated[index] * -1;
    setL7Spins(updated);
    const allUp = updated.every(s => s === 1);
    const allDown = updated.every(s => s === -1);
    if (allUp || allDown) {
      setGameScore(prev => prev + 60);
      setGameFeedback('Success! Grid spins aligned to ground state energy.');
      setTimeout(() => {
        nextLevel();
      }, 2000);
    }
  };

  const toggleL8Spin = (index) => {
    const updated = [...l8Spins];
    updated[index] = updated[index] * -1;
    setL8Spins(updated);
    const allUp = updated.every(s => s === 1);
    const allDown = updated.every(s => s === -1);
    if (allUp || allDown) {
      setGameScore(prev => prev + 80);
      setGameFeedback('Success! Harder ground state Ising problem resolved.');
      setTimeout(() => {
        nextLevel();
      }, 2000);
    }
  };

  return (
    <>
      {/* PROFESSIONAL HEADER WITH NAVIGATION CONTROLS */}
      <header className="site-header">
        <div className="header-container">
          <a href="#" className="brand" onClick={(e) => { e.preventDefault(); setActiveTab('overview'); }}>
            <img src="/NP8xIZPe_400x400.jpg" alt="Quip Logo" className="brand-logo" />
            <span className="brand-name">
              Quip<span className="brand-tag">Edu</span>
            </span>
          </a>
          <nav className="header-nav">
            <a 
              href="#" 
              className={`nav-link ${activeTab === 'overview' ? 'active' : ''}`} 
              onClick={(e) => { e.preventDefault(); setActiveTab('overview'); }}
              style={{ color: activeTab === 'overview' ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
            >
              Overview
            </a>
            <a 
              href="#" 
              className={`nav-link ${activeTab === 'wots' ? 'active' : ''}`} 
              onClick={(e) => { e.preventDefault(); setActiveTab('wots'); }}
              style={{ color: activeTab === 'wots' ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
            >
              WOTS+ Signatures
            </a>
            <a 
              href="#" 
              className={`nav-link ${activeTab === 'interlock' ? 'active' : ''}`} 
              onClick={(e) => { e.preventDefault(); setActiveTab('interlock'); }}
              style={{ color: activeTab === 'interlock' ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
            >
              Interlock Swap
            </a>
            <a 
              href="#" 
              className={`nav-link ${activeTab === 'qpow' ? 'active' : ''}`} 
              onClick={(e) => { e.preventDefault(); setActiveTab('qpow'); }}
              style={{ color: activeTab === 'qpow' ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
            >
              QPoW Mining
            </a>
            <a 
              href="#" 
              className={`nav-link ${activeTab === 'game' ? 'active' : ''}`} 
              onClick={(e) => { e.preventDefault(); setActiveTab('game'); }}
              style={{ color: activeTab === 'game' ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
            >
              Interactive Game
            </a>
          </nav>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="main-content">
        <div className="container">
          {/* HERO SECTION */}
          <section className="hero-section">
            <h1>Understand Quip Network</h1>
            <p className="hero-subtitle">
              An interactive educational simulator showcasing how Post-Quantum WOTS+ key chains, bridge-less Interlock Swaps, and Quantum Proof-of-Work (QPoW) drive the next generation of computing.
            </p>
          </section>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="tab-content active">
              <div className="grid-2">
                <div className="card">
                  <h3 className="card-title">
                    <span style={{ color: 'var(--accent-cyan)' }}>01.</span> Compute-Consensus Layer
                  </h3>
                  <p className="card-subtitle">
                    A Nakamoto-style chain where block production requires solving industrial optimization jobs.
                  </p>
                  <div className="info-box">
                    <div className="info-box-title">Useful Proof of Work (QPoW)</div>
                    <p>
                      Instead of hashing arbitrary numbers, miners direct QPU (Quantum Processing Unit) or GPU clusters to solve Ising spin glass optimization problems (e.g., TSP, knapsack, scheduling). The validated result forms a useful solution block.
                    </p>
                  </div>
                  <div className="step-card-container">
                    <div className="step-card">
                      <div className="step-num">1</div>
                      <div className="step-details">
                        <h4>Ising Model Translation</h4>
                        <p>Real-world client optimization problems are compiled into quantum-native QUBO graphs.</p>
                      </div>
                    </div>
                    <div className="step-card">
                      <div className="step-num">2</div>
                      <div className="step-details">
                        <h4>Quantum Acceleration</h4>
                        <p>QPU nodes quickly discover the absolute lowest energy ground states, earning block rewards.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title">
                    <span style={{ color: 'var(--accent-purple)' }}>02.</span> Post-Quantum Asset Layer
                  </h3>
                  <p className="card-subtitle">
                    A security wrapper deployed on existing chains to lock, move, or swap assets safely.
                  </p>
                  <div className="info-box" style={{ borderColor: 'var(--accent-purple)', background: 'rgba(124, 58, 237, 0.03)' }}>
                    <div className="info-box-title" style={{ color: 'var(--accent-purple)' }}>Rolling WOTS+ Vaults</div>
                    <p>
                      Wraps classical wallets with Winternitz One-Time Signatures. Each signature only exposes a specific hash chain level, and seamlessly prepares a new public key for the subsequent transaction.
                    </p>
                  </div>
                  <div className="step-card-container">
                    <div className="step-card">
                      <div className="step-num">3</div>
                      <div className="step-details">
                        <h4>Host Agnostic</h4>
                        <p>Wraps existing host protocols (Ethereum, Solana, Bitcoin) without protocol changes.</p>
                      </div>
                    </div>
                    <div className="step-card">
                      <div className="step-num">4</div>
                      <div className="step-details">
                        <h4>Oracle-free Atomic Swap</h4>
                        <p>Supports peer-to-peer asset exchange between dissimilar networks without bridge exploits.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="card-title">Network Participants & Economy</h3>
                <p className="card-subtitle">How different actors collaborate in the decentralized quantum economy.</p>
                <div className="grid-3">
                  <div style={{ padding: '1.25rem', background: 'var(--bg-dark)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <span className="badge badge-cyan" style={{ marginBottom: '0.5rem' }}>Compute Miner</span>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Deploys hardware (QPU/GPU) to compute solutions to active optimization blocks, collecting mint emissions.
                    </p>
                  </div>
                  <div style={{ padding: '1.25rem', background: 'var(--bg-dark)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <span className="badge badge-purple" style={{ marginBottom: '0.5rem' }}>Validator Node</span>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Stakes QUIP token to index vault commitments, route transaction batches, and secure host reorg checkpoints.
                    </p>
                  </div>
                  <div style={{ padding: '1.25rem', background: 'var(--bg-dark)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <span className="badge badge-orange" style={{ marginBottom: '0.5rem' }}>Algorithm Designer</span>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      Publishes optimization template compilers, earning royalty shares on every transaction call.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* WOTS+ PLAYGROUND TAB */}
          {activeTab === 'wots' && (
            <div className="tab-content active">
              <div className="grid-2">
                <div className="card">
                  <h3 className="card-title">WOTS+ Signature Simulation</h3>
                  <p className="card-subtitle">
                    Winternitz One-Time Signatures segment seed data into multiple parallel hash chains. Your signature only exposes hash states corresponding to message content.
                  </p>

                  <div className="form-group">
                    <label className="form-label">Private Key Seed</label>
                    <input
                      type="text"
                      className="form-input"
                      value={wotsSeed}
                      onChange={(e) => setWotsSeed(e.target.value)}
                      disabled={wotsStep > 0}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Transaction Message Intent</label>
                    <input
                      type="text"
                      className="form-input"
                      value={wotsMessage}
                      onChange={(e) => setWotsMessage(e.target.value)}
                      disabled={wotsStep === 2}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                    <button
                      className="btn btn-cyan"
                      onClick={handleWotsGenerate}
                      disabled={isWotsGenerating || isWotsSigning}
                    >
                      {isWotsGenerating ? 'Generating...' : 'Step 1: Generate Key pair'}
                    </button>
                    <button
                      className="btn btn-purple"
                      onClick={handleWotsSign}
                      disabled={wotsStep !== 1 || isWotsSigning}
                    >
                      {isWotsSigning ? 'Signing...' : 'Step 2: Sign Message'}
                    </button>
                    {wotsStep > 0 && (
                      <button
                        className="btn"
                        onClick={() => {
                          setWotsStep(0);
                          setWotsChains([]);
                          setWotsSignature(null);
                        }}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {wotsStep > 0 && (
                    <div style={{ marginTop: '2rem' }}>
                      <h4 style={{ fontFamily: 'var(--font-header)', marginBottom: '0.5rem', fontSize: '0.95rem' }}>Winternitz Hash Chain Grid:</h4>
                      <div style={{ display: 'flex', gap: '1rem', fontSize: '0.8rem', marginBottom: '0.75rem' }}>
                        <div><span className="badge badge-cyan" style={{ padding: '0.1rem 0.4rem' }}>●</span> Seed/Private</div>
                        <div><span className="badge badge-purple" style={{ padding: '0.1rem 0.4rem' }}>●</span> Revealed Signature</div>
                        <div><span className="badge badge-green" style={{ padding: '0.1rem 0.4rem' }}>●</span> Public Key Root</div>
                      </div>
                      <div className="wots-chains-container">
                        {wotsChains.map((chain) => (
                          <div className="wots-chain" key={chain.index}>
                            <div className="wots-chain-title">Chain {chain.index}</div>
                            <div className="wots-node active">0</div>
                            <div style={{ height: '8px', width: '2px', background: 'var(--border-color)', margin: '0 auto' }}></div>
                            <div className={`wots-node ${chain.signedIndex === 5 ? 'signed' : ''}`}>5</div>
                            <div style={{ height: '8px', width: '2px', background: 'var(--border-color)', margin: '0 auto' }}></div>
                            <div className={`wots-node ${chain.signedIndex === 10 ? 'signed' : ''}`}>10</div>
                            <div style={{ height: '8px', width: '2px', background: 'var(--border-color)', margin: '0 auto' }}></div>
                            <div className="wots-node pubkey">15</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="card">
                  <h3 className="card-title">Cryptographic Log Console</h3>
                  <p className="card-subtitle">Inspect the hash operations occurring during key creation and signing.</p>
                  <div className="terminal">
                    <div className="terminal-header">
                      <div className="terminal-dot dot-red"></div>
                      <div className="terminal-dot dot-yellow"></div>
                      <div className="terminal-dot dot-green"></div>
                      <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>wots_engine.stdout</span>
                    </div>
                    <div className="terminal-body" style={{ height: '350px' }}>
                      {wotsLogs.length === 0 && (
                        <div style={{ color: 'var(--text-muted)' }}>Terminal idle. Initialize key generation to stream output logs.</div>
                      )}
                      {wotsLogs.map((log, idx) => (
                        <div className="terminal-line" key={idx}>
                          <span className="terminal-prompt">&gt;</span> {log}
                        </div>
                      ))}
                    </div>
                  </div>
                  {wotsSignature && (
                    <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'rgba(22, 163, 74, 0.05)', border: '1px solid var(--accent-green)', borderRadius: '6px' }}>
                      <div style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--accent-green)' }}>TRANSACTION SIGNATURE DEPLOYED</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', wordBreak: 'break-all', marginTop: '0.25rem' }}>
                        WOTS+ Hash: {wotsSignature}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INTERLOCK TAB */}
          {activeTab === 'interlock' && (
            <div className="tab-content active">
              <div className="card">
                <h3 className="card-title">Interlock Atomic Swap Flow</h3>
                <p className="card-subtitle">
                  Atomic Swaps release escrowed funds when matching post-quantum hash constraints are verified.
                </p>

                <div className="interlock-visualizer">
                  <div className="interlock-canvas">
                    {/* Ethereum Node */}
                    <div className="chain-node ethereum">
                      <div className="chain-logo">Ξ</div>
                      <div>Ethereum Vault</div>
                      <div className="node-balance">
                        {interlockStep >= 1 && interlockStep !== 4 ? `Locked: ${aliceEthLocked} ETH` : 'Balance: 10 ETH'}
                      </div>
                      {interlockStep === 1 && <span className="badge badge-orange" style={{ fontSize: '0.6rem', marginTop: '0.25rem' }}>PROPOSED</span>}
                      {interlockStep === 2 && <span className="badge badge-purple" style={{ fontSize: '0.6rem', marginTop: '0.25rem' }}>APPROVED</span>}
                      {interlockStep === 3 && <span className="badge badge-green" style={{ fontSize: '0.6rem', marginTop: '0.25rem' }}>CLAIMED</span>}
                    </div>

                    {/* Connector Arrow */}
                    <div className="connector-path"></div>
                    <div className={`connector-arrow ${interlockStep > 0 && interlockStep !== 4 ? 'active' : ''}`}>
                      {interlockStep === 3 ? 'OK' : interlockStep === 5 ? 'SL' : 'SW'}
                    </div>

                    {/* Solana Node */}
                    <div className="chain-node solana">
                      <div className="chain-logo">◎</div>
                      <div>Solana Vault</div>
                      <div className="node-balance">
                        {interlockStep >= 1 && interlockStep !== 4 ? `Locked: ${bobSolLocked} SOL` : 'Balance: 500 SOL'}
                      </div>
                      {interlockStep === 1 && <span className="badge badge-orange" style={{ fontSize: '0.6rem', marginTop: '0.25rem' }}>PROPOSED</span>}
                      {interlockStep === 2 && <span className="badge badge-purple" style={{ fontSize: '0.6rem', marginTop: '0.25rem' }}>APPROVED</span>}
                      {interlockStep === 3 && <span className="badge badge-green" style={{ fontSize: '0.6rem', marginTop: '0.25rem' }}>CLAIMED</span>}
                    </div>
                  </div>

                  {/* Steps Indicator */}
                  <div className="interlock-steps">
                    <div className={`step-indicator ${interlockStep >= 1 ? 'complete' : interlockStep === 0 ? 'active' : ''}`}>
                      1. Propose Lockup
                    </div>
                    <div className={`step-indicator ${interlockStep >= 2 ? 'complete' : interlockStep === 1 ? 'active' : ''}`}>
                      2. Approve Vault Pairings
                    </div>
                    <div className={`step-indicator ${interlockStep >= 3 ? 'complete' : interlockStep === 2 ? 'active' : ''}`}>
                      3. Claim (Reveal & Settle)
                    </div>
                  </div>
                </div>

                <div className="grid-2">
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-header)', marginBottom: '0.5rem', fontSize: '0.95rem' }}>Simulated Actions:</h4>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                      {interlockStep < 3 && interlockStep !== 4 && interlockStep !== 5 && (
                        <button className="btn btn-cyan" onClick={handleInterlockNext}>
                          {interlockStep === 0 && 'Action 1: Propose Swap'}
                          {interlockStep === 1 && 'Action 2: Approve Escrows'}
                          {interlockStep === 2 && 'Action 3: Claim Funds'}
                        </button>
                      )}
                      {interlockStep === 1 && (
                        <button className="btn btn-red" onClick={handleInterlockCancel}>
                          Abort (Proposal Timeout)
                        </button>
                      )}
                      {interlockStep === 2 && (
                        <button className="btn btn-red" onClick={handleInterlockSlash}>
                          Trigger Slash (Approval Default)
                        </button>
                      )}
                      {interlockStep >= 3 && (
                        <button className="btn" onClick={resetInterlock}>
                          Restart Simulation
                        </button>
                      )}
                    </div>

                    <div className="info-box" style={{ marginTop: '1.5rem' }}>
                      <div className="info-box-title">Cryptographic Atomicity</div>
                      <p>
                        The interlock protocol utilizes conditional WOTS+ vault rules. Revealing the swap signature to withdraw SOL on Solana automatically publishes the decryption key component to Bob, authorizing his claim on Ethereum. No intermediate bridge validator is involved.
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 style={{ fontFamily: 'var(--font-header)', marginBottom: '0.5rem', fontSize: '0.95rem' }}>Interlock Protocol Event Log:</h4>
                    <div className="terminal">
                      <div className="terminal-header">
                        <div className="terminal-dot dot-red"></div>
                        <div className="terminal-dot dot-yellow"></div>
                        <div className="terminal-dot dot-green"></div>
                        <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>interlock_daemon.log</span>
                      </div>
                      <div className="terminal-body" style={{ height: '180px' }}>
                        {interlockLogs.map((log, idx) => (
                          <div className="terminal-line" key={idx}>
                            <span style={{ color: 'var(--accent-cyan)' }}>*</span> {log}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* QPOW MINING TAB */}
          {activeTab === 'qpow' && (
            <div className="tab-content active">
              <div className="grid-2">
                <div className="card">
                  <h3 className="card-title">Quantum Proof-of-Work Mining</h3>
                  <p className="card-subtitle">
                    Mine blocks by resolving industrial optimization jobs instead of redundant classical hashing.
                  </p>

                  {/* Hardware selectors */}
                  <div className="hardware-selectors">
                    <div
                      className={`hw-card ${miningHardware === 'cpu' ? 'active' : ''}`}
                      onClick={() => !isMining && setMiningHardware('cpu')}
                      style={{ cursor: isMining ? 'not-allowed' : 'pointer', opacity: isMining ? 0.6 : 1 }}
                    >
                      <div className="hw-title">
                        <span>Classical Cluster (CPU/GPU)</span>
                        {miningHardware === 'cpu' && <span className="badge badge-cyan">Active</span>}
                      </div>
                      <div className="hw-desc">Simulated traditional node solving optimization models iteratively.</div>
                    </div>

                    <div
                      className={`hw-card ${miningHardware === 'qpu' ? 'active' : ''}`}
                      onClick={() => !isMining && setMiningHardware('qpu')}
                      style={{ cursor: isMining ? 'not-allowed' : 'pointer', opacity: isMining ? 0.6 : 1 }}
                    >
                      <div className="hw-title">
                        <span>Quantum Hardware (QPU)</span>
                        {miningHardware === 'qpu' && <span className="badge badge-cyan">Active</span>}
                      </div>
                      <div className="hw-desc">Leverages quantum annealing properties to search state spaces simultaneously.</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                    <button
                      className={`btn ${isMining ? 'btn-red' : 'btn-cyan'}`}
                      onClick={toggleMining}
                      style={{ width: '150px' }}
                    >
                      {isMining ? 'Stop Mining' : 'Start Mining'}
                    </button>
                  </div>

                  {/* Stat dashboard */}
                  <div className="mining-dashboard">
                    <div className="mining-stat">
                      <div className="stat-label">Solving Speed</div>
                      <div className="stat-value">
                        {hashRate > 0 ? `${(hashRate / 1000).toFixed(1)} KH/s` : '0 H/s'}
                      </div>
                    </div>
                    <div className="mining-stat">
                      <div className="stat-label">Blocks Verified</div>
                      <div className="stat-value">{blocksSolved}</div>
                    </div>
                    <div className="mining-stat">
                      <div className="stat-label">QUIP Earnings</div>
                      <div className="stat-value" style={{ color: 'var(--accent-green)' }}>
                        {quipEarned} QUIP
                      </div>
                    </div>
                    <div className="mining-stat">
                      <div className="stat-label">Streak Bonus</div>
                      <div className="stat-value" style={{ color: 'var(--accent-orange)' }}>
                        {miningStreak}x
                      </div>
                    </div>
                  </div>

                  <div className="problem-card">
                    <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                      Ising Spin System Map (QUBO Grid)
                    </h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      Searching for the absolute lowest energy ground state configuration (H = -Σ J_ij s_i s_j).
                    </p>
                    <div className="problem-grid">
                      {quboGrid.map((spin, idx) => (
                        <div className={`qubo-node ${spin === 1 ? 'up' : spin === -1 ? 'down' : ''}`} key={idx}>
                          {spin === 1 ? '↑' : spin === -1 ? '↓' : '0'}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3 className="card-title">Miner Console stdout</h3>
                  <p className="card-subtitle">Real-time terminal tracking block mining steps and Ising model parameters.</p>
                  <div className="terminal">
                    <div className="terminal-header">
                      <div className="terminal-dot dot-red"></div>
                      <div className="terminal-dot dot-yellow"></div>
                      <div className="terminal-dot dot-green"></div>
                      <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>qpow_miner.stdout</span>
                    </div>
                    <div className="terminal-body" style={{ height: '350px' }}>
                      {miningLogs.map((log, idx) => (
                        <div className="terminal-line" key={idx}>
                          <span className="terminal-prompt">&gt;</span> {log}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 10-LEVEL GAME TAB */}
          {activeTab === 'game' && (
            <div className="tab-content active">
              <div className="card">
                <h3 className="card-title">Quip Campaign: 10-Level Security & Optimization Mission</h3>
                <p className="card-subtitle">
                  Progress through 10 targeted educational challenges to verify your understanding of post-quantum mechanics and useful work consensus.
                </p>

                {gameLevel === 0 && (
                  <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                    <div style={{ fontSize: '3.5rem', marginBottom: '1.25rem' }}>🎮</div>
                    <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.35rem', marginBottom: '0.75rem' }}>Enter the Quantum Defense Force</h4>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 1.5rem auto', fontSize: '0.92rem' }}>
                      Work through 10 interactive levels mapping cryptography nodes, syncing atomic escrows, solving Ising spin variables, and deploying nominators.
                    </p>
                    <button className="btn btn-cyan" onClick={startGame}>Start Level 1</button>
                  </div>
                )}

                {/* LEVEL 1 */}
                {gameLevel === 1 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-purple">Level 1/10: Winternitz Base Hashing</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                      Winternitz One-Time Signatures (WOTS+) segment private key seeds into separate chains. To sign, each message digit is mapped to a hashing depth.
                    </p>
                    <div className="info-box" style={{ borderColor: 'var(--accent-purple)', background: 'rgba(124, 58, 237, 0.02)' }}>
                      <p><strong>Mission:</strong> The message contains hex character <strong style={{ color: 'var(--accent-purple)', fontFamily: 'var(--font-mono)' }}>"{l1TargetHex}"</strong>. How many hash iterations are required to compute this signature node?</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center', margin: '1.5rem 0' }}>
                      {Array.from({ length: 16 }).map((_, i) => (
                        <button key={i} className="btn" onClick={() => submitAnswer(i)}>{i}</button>
                      ))}
                    </div>
                  </div>
                )}

                {/* LEVEL 2 */}
                {gameLevel === 2 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-purple">Level 2/10: Validator Verification Math</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                      To verify, a validator reconstructs the public key from the signature node.
                    </p>
                    <div className="info-box" style={{ borderColor: 'var(--accent-purple)', background: 'rgba(124, 58, 237, 0.02)' }}>
                      <p><strong>Mission:</strong> A signature node represents hash depth index <strong style={{ color: 'var(--accent-cyan)' }}>{l2TargetIndex}</strong> (out of w-1 = 15 total hashes). How many *more* times must the validator hash it to verify the public key?</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center', margin: '1.5rem 0' }}>
                      {Array.from({ length: 16 }).map((_, i) => (
                        <button key={i} className="btn" onClick={() => submitAnswer(i)}>{i}</button>
                      ))}
                    </div>
                  </div>
                )}

                {/* LEVEL 3 */}
                {gameLevel === 3 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-orange">Level 3/10: Interlock Phase 1 - Propose</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                      What occurs when Alice and Bob initiate an atomic swap transaction under the Interlock protocol?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('A')}>
                        <strong>A)</strong> Both parties deposit assets into independent timelocked vaults on their host chains.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('B')}>
                        <strong>B)</strong> Alice broadcasts her raw WOTS+ private key directly to Bob.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('C')}>
                        <strong>C)</strong> The assets are pooled together in an intermediate bridge contract.
                      </button>
                    </div>
                  </div>
                )}

                {/* LEVEL 4 */}
                {gameLevel === 4 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-orange">Level 4/10: Interlock Phase 2 - Approve</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                      What defines the Approval state of the Interlock lifecycle?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('A')}>
                        <strong>A)</strong> Assets are immediately released to the claimers.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('B')}>
                        <strong>B)</strong> A multi-party MPC network votes on transaction validity.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('C')}>
                        <strong>C)</strong> Both parties commit their respective WOTS+ public keys, lock the pairings, and start the timer.
                      </button>
                    </div>
                  </div>
                )}

                {/* LEVEL 5 */}
                {gameLevel === 5 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-orange">Level 5/10: Interlock Phase 3 - Claim</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                      How is cryptographic atomicity achieved during the final Claim step of an atomic swap?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('A')}>
                        <strong>A)</strong> An off-chain oracle executes the matching payout.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('B')}>
                        <strong>B)</strong> Alice claims on Solana by exposing her secret, which Bob reads from the ledger to unlock Ethereum.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('C')}>
                        <strong>C)</strong> Both chains verify a zero-knowledge proof of consensus validity.
                      </button>
                    </div>
                  </div>
                )}

                {/* LEVEL 6 */}
                {gameLevel === 6 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-red">Level 6/10: Delinquency and Slashing</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                      What occurs if a participant approves an atomic swap but defaults/fails to claim before the timelock expires?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('A')}>
                        <strong>A)</strong> The transaction is reverted with no penalties.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('B')}>
                        <strong>B)</strong> The validator network splits the funds.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('C')}>
                        <strong>C)</strong> The active counterparty can trigger a slashing penalty to capture the delinquent stakeholder's collateral.
                      </button>
                    </div>
                  </div>
                )}

                {/* LEVEL 7 */}
                {gameLevel === 7 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-green">Level 7/10: Ground State Ising Align</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                      Mine the block. QPoW miners solve optimization problems mapped as Ising spins. Align all spin arrows to match.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', margin: '1.5rem 0' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '70px 70px', gap: '0.5rem' }}>
                        {l7Spins.map((spin, idx) => (
                          <button key={idx} className={`qubo-node ${spin === 1 ? 'up' : 'down'}`} style={{ height: '70px', width: '70px', fontSize: '1.8rem', cursor: 'pointer', border: '2px solid var(--border-color)' }} onClick={() => toggleL7Spin(idx)}>
                            {spin === 1 ? '↑' : '↓'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* LEVEL 8 */}
                {gameLevel === 8 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-green">Level 8/10: Complex Ground State Challenge</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                      Resolve this harder Ising spin glass simulation block. Align all nodes again.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', margin: '1.5rem 0' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '70px 70px', gap: '0.5rem' }}>
                        {l8Spins.map((spin, idx) => (
                          <button key={idx} className={`qubo-node ${spin === 1 ? 'up' : 'down'}`} style={{ height: '70px', width: '70px', fontSize: '1.8rem', cursor: 'pointer', border: '2px solid var(--border-color)' }} onClick={() => toggleL8Spin(idx)}>
                            {spin === 1 ? '↑' : '↓'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* LEVEL 9 */}
                {gameLevel === 9 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-cyan">Level 9/10: Token Accrual Cycle</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                      What token utility design creates scarcity and price support as network transactions grow?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('A')}>
                        <strong>A)</strong> Emitting newly-minted tokens to nominators based on arbitrary algorithm speed.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('B')}>
                        <strong>B)</strong> Utilizing transaction fees to purchase stablecoins and locking them in active trading pairs in LP.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('C')}>
                        <strong>C)</strong> Staking yields increasing exponentially depending on the quantity of CPU nodes online.
                      </button>
                    </div>
                  </div>
                )}

                {/* LEVEL 10 */}
                {gameLevel === 10 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-cyan">Level 10/10: Canary Nodes functionality</span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                      What is the primary role of a Canary Node in the Quip consensus hierarchy?
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('A')}>
                        <strong>A)</strong> Tracking chain reorgs and attesting canonical vault checkpoints on host networks.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('B')}>
                        <strong>B)</strong> Writing compiler reductions from QUBO to Ising graphs.
                      </button>
                      <button className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} onClick={() => submitAnswer('C')}>
                        <strong>C)</strong> Resolving zero-day exploits on behalf of the DAO core team.
                      </button>
                    </div>
                  </div>
                )}

                {/* VICTORY PAGE */}
                {gameLevel === 11 && (
                  <div style={{ textAlign: 'center', padding: '2rem 0', animation: 'fadeIn 0.3s ease-out' }}>
                    <div style={{ fontSize: '3.5rem', marginBottom: '1.25rem' }}>🏆</div>
                    <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.6rem', marginBottom: '0.75rem', color: 'var(--accent-green)' }}>Quantum Defense Specialist Certified!</h4>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 1.5rem auto', fontSize: '0.95rem' }}>
                      Outstanding! You completed all 10 levels of the QuipEdu campaign, scoring <strong style={{ color: 'var(--text-primary)' }}>{gameScore} points</strong>.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                      <button className="btn btn-cyan" onClick={startGame}>Play Again</button>
                      <button className="btn" onClick={() => setActiveTab('overview')}>Explore Platform Docs</button>
                    </div>
                  </div>
                )}

                {gameFeedback && (
                  <div style={{ marginTop: '1.5rem', padding: '0.75rem 1rem', background: '#ffffff', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.88rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
                    {gameFeedback}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* PROFESSIONAL FOOTER */}
      <footer className="site-footer">
        <div className="footer-container">
          <div className="footer-grid">
            <div className="footer-info">
              <h4>QuipEdu Portal</h4>
              <p>
                An open-source interactive education simulator designed to demonstrate post-quantum cryptographic pathways and decentralized quantum computing protocols. Built for newcomers to understand the intersection of blockchain security and quantum physics.
              </p>
            </div>
            <div className="footer-links">
              <h5>Quip Resources</h5>
              <ul>
                <li><a href="https://quip.gitbook.io/docs/getting-started/what-is-quip" target="_blank" rel="noopener noreferrer">What is Quip?</a></li>
                <li><a href="https://quip.gitbook.io/docs/getting-started/quip-sdk" target="_blank" rel="noopener noreferrer">Quip SDK</a></li>
                <li><a href="https://quip.gitbook.io/docs/getting-started/quickstart" target="_blank" rel="noopener noreferrer">Quickstart Guide</a></li>
              </ul>
            </div>
            <div className="footer-links">
              <h5>Technology</h5>
              <ul>
                <li><a href="https://quip.gitbook.io/docs/basics/key-properties" target="_blank" rel="noopener noreferrer">Key Properties</a></li>
                <li><a href="https://quip.gitbook.io/docs/basics/quip-lifecycle" target="_blank" rel="noopener noreferrer">Lifecycle Stages</a></li>
                <li><a href="https://quip.gitbook.io/docs/network/participants" target="_blank" rel="noopener noreferrer">Participants Map</a></li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} QuipEdu. Powered by Quip Network protocol specs.</span>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <span className="badge badge-cyan">Quantum PoW</span>
              <span className="badge badge-purple">WOTS+</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

export default App;
