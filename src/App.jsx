import React, { useState, useEffect, useRef } from 'react';

// Pool of 30 High-Quality Educational Questions about Quip Network
const QUESTIONS_POOL = [
  {
    topic: 'WOTS+ Cryptography',
    question: 'Winternitz One-Time Signatures (WOTS+) belong to which cryptographic family?',
    options: [
      { key: 'A', text: 'Hash-based cryptography (quantum-resistant)' },
      { key: 'B', text: 'Elliptic Curve Cryptography (ECC)' },
      { key: 'C', text: 'Lattice-based cryptography' }
    ],
    correctKey: 'A',
    explanation: 'WOTS+ is a hash-based one-time signature scheme that relies only on the security of the underlying cryptographic hash function, making it highly quantum-resistant.'
  },
  {
    topic: 'WOTS+ Cryptography',
    question: 'How does WOTS+ optimize public key size compared to standard WOTS?',
    options: [
      { key: 'A', text: 'By utilizing a chaining function with checksums to prevent forgery' },
      { key: 'B', text: 'By increasing private key segment lengths' },
      { key: 'C', text: 'By using zero-knowledge proofs to hide public key values' }
    ],
    correctKey: 'A',
    explanation: 'WOTS+ introduced a chaining function that prevents attackers from forging signatures by hashing further up the chain, allowing shorter checksums and smaller keys.'
  },
  {
    topic: 'WOTS+ Cryptography',
    question: 'Why does Quip utilize a rolling WOTS+ key chain?',
    options: [
      { key: 'A', text: 'WOTS+ keys are one-time use; each transaction must sign and declare the next WOTS+ public key' },
      { key: 'B', text: 'To accelerate CPU optimization mining speed' },
      { key: 'C', text: 'To store encrypted files permanently on-chain' }
    ],
    correctKey: 'A',
    explanation: 'Because Winternitz signatures expose parts of the key chain during signing, reusing a key would compromise security. Quip rolls forward by committing to a new public key in each block.'
  },
  {
    topic: 'Asset Layer',
    question: 'Where does Quip deploy its post-quantum asset wrapper?',
    options: [
      { key: 'A', text: 'Directly on existing host blockchains like Ethereum or Solana as smart accounts' },
      { key: 'B', text: 'On a separate offline centralized storage database' },
      { key: 'C', text: 'Exclusively on custom hardware QPUs' }
    ],
    correctKey: 'A',
    explanation: 'Quip acts as a portable wrap deployed on existing chains. It locks host native assets in smart accounts protected by post-quantum signatures without requiring native protocol forks.'
  },
  {
    topic: 'QPoW Consensus',
    question: 'What represents the "Useful Proof of Work" in QPoW consensus?',
    options: [
      { key: 'A', text: 'Solving industrial optimization problems mapped to Ising spin glass models' },
      { key: 'B', text: 'Finding double-SHA256 hash collisions' },
      { key: 'C', text: 'Measuring host chain block propagation latency' }
    ],
    correctKey: 'A',
    explanation: 'Instead of wasteful hash loops, Quip miners direct processors (QPUs/GPUs) to solve real optimization challenges compiled into Ising/QUBO formulations.'
  },
  {
    topic: 'QPoW Consensus',
    question: 'Which problem class is native to QPoW Ising solver subnets?',
    options: [
      { key: 'A', text: 'QUBO (Quadratic Unconstrained Binary Optimization)' },
      { key: 'B', text: 'Linear regression matrix equations' },
      { key: 'C', text: 'Symmetric block decryption (AES-256)' }
    ],
    correctKey: 'A',
    explanation: 'QUBO models directly map to the physical spin states of Ising models, which can be solved efficiently on quantum annealers or GPU accelerators.'
  },
  {
    topic: 'QPoW Consensus',
    question: 'What computational complexity property makes QPoW feasible for classical validators?',
    options: [
      { key: 'A', text: 'NP-hard to solve (hard for miners), but efficiently checkable in P-time (easy for validators)' },
      { key: 'B', text: 'Polynomial-time to both solve and verify' },
      { key: 'C', text: 'Undecidable validation complexity' }
    ],
    correctKey: 'A',
    explanation: 'Useful work consensus requires that validator nodes check block validity in microseconds. Ising optimization is NP-hard to solve, but verifying a discovered ground state is incredibly fast on standard CPUs.'
  },
  {
    topic: 'Interlock Swap',
    question: 'How does the Interlock protocol execute atomic swaps across different chains?',
    options: [
      { key: 'A', text: 'By cryptographically exchanging WOTS+ secret keys without bridges or third-party oracles' },
      { key: 'B', text: 'By routing tokens through a decentralized network of trust bridge nodes' },
      { key: 'C', text: 'By operating an off-chain centralized liquidity matching engine' }
    ],
    correctKey: 'A',
    explanation: 'Alice and Bob execute atomic swaps peer-to-peer by locking funds with conditional WOTS+ constraints. Claiming funds on one chain automatically reveals the key needed for the other claim.'
  },
  {
    topic: 'Interlock Swap',
    question: 'In Interlock, what defines the Propose stage?',
    options: [
      { key: 'A', text: 'Both parties deposit assets into independent, secure escrows on host chains' },
      { key: 'B', text: 'Alice publishes her raw private seed to the public ledger' },
      { key: 'C', text: 'Bob claims his tokens after verifying the signature' }
    ],
    correctKey: 'A',
    explanation: 'The Propose stage initiates the atomic swap lifecycle by committing collateral to the host vault contracts.'
  },
  {
    topic: 'Interlock Swap',
    question: 'In Interlock, what happens during the Approve stage?',
    options: [
      { key: 'A', text: 'Both parties commit their rolling public keys, pair the vaults, and initiate timelocks' },
      { key: 'B', text: 'The locked collateral is refunded back to creators' },
      { key: 'C', text: 'The validator node slashes the inactive wallet' }
    ],
    correctKey: 'A',
    explanation: 'Approval accepts the proposal conditions, binds the wallets under strict on-chain constraints, and kicks off the safety timelocks.'
  },
  {
    topic: 'Interlock Swap',
    question: 'In Interlock, how does the Claim phase secure funds atomically?',
    options: [
      { key: 'A', text: 'Alice claims on Solana by revealing her key, which Bob extracts from the ledger to claim on Ethereum' },
      { key: 'B', text: 'Host contracts swap assets automatically without requiring transaction signatures' },
      { key: 'C', text: 'A centralized oracle executes the wire transfer' }
    ],
    correctKey: 'A',
    explanation: 'Because the key is revealed on-chain during Alice\'s claim, Bob gets immediate cryptographic access to settle his half of the trade.'
  },
  {
    topic: 'Interlock Swap',
    question: 'What occurs if the Interlock proposal expires without being approved?',
    options: [
      { key: 'A', text: 'A safe refund triggers, returning all locked deposits to the original owners' },
      { key: 'B', text: 'The locked assets are permanently burned' },
      { key: 'C', text: 'The Quip Treasury claims the escrow' }
    ],
    correctKey: 'A',
    explanation: 'Before approval, a proposal is harmless. If the initial proposal timer expires, creators withdraw their collateral cleanly.'
  },
  {
    topic: 'Interlock Swap',
    question: 'Under what condition is Bob\'s deposit slashed in the Interlock swap?',
    options: [
      { key: 'A', text: 'Bob fails to claim before the active Timelock expires after Approval' },
      { key: 'B', text: 'Bob cancels the transaction before Approval' },
      { key: 'C', text: 'Bob triggers a manual validation check' }
    ],
    correctKey: 'A',
    explanation: 'Once approved, the trade must settle. If Bob defaults or fails to act after Alice has committed, Alice can trigger a slashing penalty to capture Bob\'s collateral.'
  },
  {
    topic: 'Tokenomics',
    question: 'What is the token standard for QUIP on Substrate networks?',
    options: [
      { key: 'A', text: 'PSP-3' },
      { key: 'B', text: 'ERC-20' },
      { key: 'C', text: 'SPL' }
    ],
    correctKey: 'A',
    explanation: 'QUIP relies on the native PSP-3 standard on Substrate, and is wrapped as ERC-20 on Ethereum and SPL on Solana.'
  },
  {
    topic: 'Tokenomics',
    question: 'What is the total committed supply of QUIP tokens?',
    options: [
      { key: 'A', text: '1 Billion' },
      { key: 'B', text: '100 Million' },
      { key: 'C', text: '10 Billion' }
    ],
    correctKey: 'A',
    explanation: 'The Quip Network token standard defines a fixed supply limit of 1,000,000,000 (1 Billion) tokens.'
  },
  {
    topic: 'Tokenomics',
    question: 'How does the QUIP protocol capture transaction value to drive token scarcity?',
    options: [
      { key: 'A', text: 'By purchasing stablecoins from fees and locking them in active trading pairs in LP' },
      { key: 'B', text: 'By burning 100% of staker emissions' },
      { key: 'C', text: 'By minting infinite block rewards' }
    ],
    correctKey: 'A',
    explanation: 'Quip captures fees to buy stablecoins and locks them 50/50 in liquidity pools, reducing float and driving long-term price stability.'
  },
  {
    topic: 'Staking',
    question: 'What is the primary role of a Nominator in the Quip consensus hierarchy?',
    options: [
      { key: 'A', text: 'Delegating capital to secure Validator nodes and sharing yield' },
      { key: 'B', text: 'Compiling QUBO graph models' },
      { key: 'C', text: 'Directly solving Ising spin Hamiltonian equations' }
    ],
    correctKey: 'A',
    explanation: 'Nominators back trusted validator nodes with their QUIP stake, securing transaction batching while collecting yield.'
  },
  {
    topic: 'Staking',
    question: 'What is the core function of a Canary Node?',
    options: [
      { key: 'A', text: 'Tracking reorgs to checkpoint vault states and protect host networks' },
      { key: 'B', text: 'Operating CPU mining clusters' },
      { key: 'C', text: 'Compiling swap rules' }
    ],
    correctKey: 'A',
    explanation: 'Canary nodes act as lightweight sentinels, attesting block presence to secure vaults against host chain rewind attacks.'
  },
  {
    topic: 'Pipeline Marketplace',
    question: 'Who compiles optimization templates from QUBO to Ising graphs?',
    options: [
      { key: 'A', text: 'Algorithm Designers' },
      { key: 'B', text: 'Canary Nodes' },
      { key: 'C', text: 'Nominators' }
    ],
    correctKey: 'A',
    explanation: 'Algorithm Designers construct pipeline reducers and templates, earning royalties for translating client data.'
  },
  {
    topic: 'Useful Subnets',
    question: 'What represents the first useful subnet on the Quip Network?',
    options: [
      { key: 'A', text: 'Optimization (Knapsack, TSP, SVP, scheduling)' },
      { key: 'B', text: 'Factoring prime integers' },
      { key: 'C', text: 'Verifiable random functions' }
    ],
    correctKey: 'A',
    explanation: 'The launch subnet targets QUBO/Ising optimization models due to high industrial utility and clear verification pathways.'
  },
  {
    topic: 'WOTS+ Cryptography',
    question: 'What does the Winternitz parameter "w" represent in WOTS+?',
    options: [
      { key: 'A', text: 'The size of the digit alphabet, determining signature size vs computational hashing time' },
      { key: 'B', text: 'The total number of public key roots' },
      { key: 'C', text: 'The block emission duration' }
    ],
    correctKey: 'A',
    explanation: 'Parameter w (typically w=16) controls the trade-off. Larger values compress the signature size but increase hash loops.'
  },
  {
    topic: 'QUIP Lifecycle',
    question: 'Which state represents the active proposal signal in the QUIP Lifecycle?',
    options: [
      { key: 'A', text: 'Propose' },
      { key: 'B', text: 'Claim' },
      { key: 'C', text: 'Timelock' }
    ],
    correctKey: 'A',
    explanation: 'The proposed state broadcasts that a client is ready to perform an swap and has escrowed tokens.'
  },
  {
    topic: 'QUIP Virtues',
    question: 'Which transaction property is guaranteed by QUIP protocol executions?',
    options: [
      { key: 'A', text: 'ACID (Atomicity, Consistency, Isolation, Durability)' },
      { key: 'B', text: 'BASE consistency' },
      { key: 'C', text: 'Probabilistic settlement' }
    ],
    correctKey: 'A',
    explanation: 'Every QUIP transaction is strictly atomic: it either settles completely or reverts fully, ensuring absolute consistency.'
  },
  {
    topic: 'Governance',
    question: 'What utility does owning the QUIP token provide besides compute credits?',
    options: [
      { key: 'A', text: 'Governance votes in the Quip Network DAO' },
      { key: 'B', text: 'Direct access to classical CPU cloud storage' },
      { key: 'C', text: 'Zero-fee host network transfers' }
    ],
    correctKey: 'A',
    explanation: 'QUIP token holders manage standard parameters and pipeline expansions through decentralized DAO voting.'
  },
  {
    topic: 'QPoW Consensus',
    question: 'In QPoW, why does quantum hardware (QPU) outpace classical hardware?',
    options: [
      { key: 'A', text: 'QPUs search exponential state spaces simultaneously via quantum superposition' },
      { key: 'B', text: 'QPUs operate at higher electrical voltages' },
      { key: 'C', text: 'QPUs have higher memory clock speeds' }
    ],
    correctKey: 'A',
    explanation: 'Quantum annealers and QPUs manipulate quantum bits (qubits) to solve optimization Hamiltonians in a single hardware step.'
  },
  {
    topic: 'Asset Layer',
    question: 'What guarantees vault safety in QUIP accounts during host chain reorgs?',
    options: [
      { key: 'A', text: 'Vault hash-chain remains independent and can always withdraw assets back' },
      { key: 'B', text: 'Oracle validator nodes vote manually on the state' },
      { key: 'C', text: 'Decentralized mixers restore states' }
    ],
    correctKey: 'A',
    explanation: 'Since rolling keys form an immutable hash-chain, reorgs do not break ownership history. Assets are safely returned.'
  },
  {
    topic: 'WOTS+ Cryptography',
    question: 'During WOTS+ signature validation, who executes the remaining hashing iterations?',
    options: [
      { key: 'A', text: 'The public host chain transaction consensus validator' },
      { key: 'B', text: 'The client wallet interface' },
      { key: 'C', text: 'The active compute miner' }
    ],
    correctKey: 'A',
    explanation: 'The host smart contract acts as the validator, hashing signature elements to check if they match the committed public key.'
  },
  {
    topic: 'Tokenomics',
    question: 'Which HSL property drives the price stability of the QUIP token economy?',
    options: [
      { key: 'A', text: 'Capture liquidity pool locking from transaction fees' },
      { key: 'B', text: 'Dynamic block reward emissions every month' },
      { key: 'C', text: 'Staking pool delegations' }
    ],
    correctKey: 'A',
    explanation: 'By converting transaction fees into stable LP assets, Quip builds a deep liquidity backing for the native token.'
  },
  {
    topic: 'Bug Bounty',
    question: 'How does the built-in bug bounty verify that standard cryptography has been compromised?',
    options: [
      { key: 'A', text: 'A whitehat using quantum supremacy can slash stakes and claim a bounty' },
      { key: 'B', text: 'DAO developers release regular audit papers' },
      { key: 'C', text: 'Canary nodes scan GitHub repositories' }
    ],
    correctKey: 'A',
    explanation: 'The protocol reserves stakes as a bounty. A researcher proving ECC256 or WOTS+ is compromised can claim bounty rewards on-chain.'
  },
  {
    topic: 'Sinnet Marketplace',
    question: 'What happens when a custom template is executed in the Sinnet Pipeline marketplace?',
    options: [
      { key: 'A', text: 'Pluggable template and algorithm authors earn royalty distributions' },
      { key: 'B', text: 'Miner nodes are slashed automatically' },
      { key: 'C', text: 'Canary nodes aggregate the stakes' }
    ],
    correctKey: 'A',
    explanation: 'Authors of templates and reducers receive an automated percentage of compute execution fees, driving developer incentives.'
  }
];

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

  // --- HYBRID SHUFFLED 10-LEVEL GAME CAMPAIGN ---
  const [gameState, setGameState] = useState('idle'); // 'idle', 'playing', 'victory'
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0); // 0 to 9
  const [gameScore, setGameScore] = useState(0);
  const [gameFeedback, setGameFeedback] = useState('');
  const [activeCampaignLevels, setActiveCampaignLevels] = useState([]);
  
  // Interactive puzzle configurations for levels
  const [gameSeed, setGameSeed] = useState('quantum_puzzle_seed_789');
  const [gameWotsChains, setGameWotsChains] = useState([]);
  const [gameWotsTargetDigit, setGameWotsTargetDigit] = useState(0);
  const [gameWotsFeedback, setGameWotsFeedback] = useState('');
  const [gameWotsSolved, setGameWotsSolved] = useState(false);

  const [gameInterlockStep, setGameInterlockStep] = useState(0);
  const [gameInterlockLogs, setGameInterlockLogs] = useState([]);
  const [gameInterlockSolved, setGameInterlockSolved] = useState(false);

  const [gameSpins, setGameSpins] = useState([1, -1, -1, 1]);
  const [gameSpinsSolved, setGameSpinsSolved] = useState(false);

  // New Interactive Quests States
  const [gameTokenomicsLP, setGameTokenomicsLP] = useState(30);
  const [gameTokenomicsVal, setGameTokenomicsVal] = useState(40);
  const [gameTokenomicsRoy, setGameTokenomicsRoy] = useState(30);
  const [gameTokenomicsSolved, setGameTokenomicsSolved] = useState(false);

  const [gameHashVerifTarget, setGameHashVerifTarget] = useState(5);
  const [gameHashVerifCurrent, setGameHashVerifCurrent] = useState(0);
  const [gameHashVerifCurrentHash, setGameHashVerifCurrentHash] = useState('');
  const [gameHashVerifStartHash, setGameHashVerifStartHash] = useState('');
  const [gameHashVerifSolved, setGameHashVerifSolved] = useState(false);

  const [gamePipelineItems, setGamePipelineItems] = useState([]);
  const [gamePipelineSolved, setGamePipelineSolved] = useState(false);

  const [gameCanaryCheckpoints, setGameCanaryCheckpoints] = useState([]);
  const [gameCanarySolved, setGameCanarySolved] = useState(false);

  // Quiz specifics
  const [selectedOption, setSelectedOption] = useState(null);
  const [hasAnswered, setHasAnswered] = useState(false);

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

  // --- SHUFFLED CAMPAIGN ENGINE WITH MIXED PUZZLES ---
  const startCampaign = () => {
    // 1. Pick exactly 3 random quizzes from the 30-pool
    const shuffledPool = [...QUESTIONS_POOL].sort(() => Math.random() - 0.5);
    const selectedQuizzes = shuffledPool.slice(0, 3).map(q => {
      // Shuffling choices for this quiz
      const correctOptText = q.options.find(o => o.key === q.correctKey).text;
      const shuffledOptions = [...q.options].sort(() => Math.random() - 0.5);
      const mappedOptions = shuffledOptions.map((opt, index) => {
        const key = ['A', 'B', 'C'][index];
        return { key, text: opt.text, isCorrect: opt.text === correctOptText };
      });
      
      const newCorrectKey = mappedOptions.find(o => o.isCorrect).key;
      return {
        type: 'quiz',
        topic: q.topic,
        question: q.question,
        options: mappedOptions,
        correctKey: newCorrectKey,
        explanation: q.explanation
      };
    });

    // 2. Define the 7 interactive puzzles
    const puzzleLevels = [
      { type: 'wots_puzzle', topic: 'WOTS+ Verification Game' },
      { type: 'interlock_puzzle', topic: 'Interlock Swap Timeline' },
      { type: 'qpow_puzzle', topic: 'Ising Spin Optimization' },
      { type: 'tokenomics_puzzle', topic: 'Quip Fee Allocation' },
      { type: 'hash_verification_puzzle', topic: 'Post-Quantum Verification Path' },
      { type: 'pipeline_puzzle', topic: 'Sinnet Compiler Pipeline' },
      { type: 'canary_puzzle', topic: 'Canary Reorg Defense' }
    ];

    // 3. Mix and shuffle everything together to form exactly 10 levels
    const combinedLevels = [...selectedQuizzes, ...puzzleLevels].sort(() => Math.random() - 0.5);
    
    setActiveCampaignLevels(combinedLevels);
    setGameScore(0);
    setCurrentLevelIndex(0);
    setGameState('playing');
    setGameFeedback('');
    setSelectedOption(null);
    setHasAnswered(false);

    // Initialize level 1 sub-states if needed
    initializeLevelState(combinedLevels[0]);
  };

  const initializeLevelState = (levelObj) => {
    if (!levelObj) return;
    if (levelObj.type === 'wots_puzzle') {
      const digit = Math.floor(Math.random() * 11) + 2; // Random target 2-12
      setGameWotsTargetDigit(digit);
      setGameWotsSolved(false);
      setGameWotsFeedback('');
      
      // Build dummy chain
      const priv = pseudoHash(`${gameSeed}_priv`);
      let hash = priv;
      const chainHashes = [hash];
      for (let s = 1; s <= 15; s++) {
        hash = pseudoHash(hash + `_step_${s}`);
        chainHashes.push(hash);
      }
      setGameWotsChains(chainHashes);
    } else if (levelObj.type === 'interlock_puzzle') {
      setGameInterlockStep(0);
      setGameInterlockSolved(false);
      setGameInterlockLogs(['System: Swap initialized. Execute step 1.']);
    } else if (levelObj.type === 'qpow_puzzle') {
      setGameSpins([-1, 1, 1, -1]);
      setGameSpinsSolved(false);
    } else if (levelObj.type === 'tokenomics_puzzle') {
      // Setup random wrong percentages that sum to 100%
      setGameTokenomicsLP(20);
      setGameTokenomicsVal(50);
      setGameTokenomicsRoy(30);
      setGameTokenomicsSolved(false);
      setGameFeedback('');
    } else if (levelObj.type === 'hash_verification_puzzle') {
      const targetIter = Math.floor(Math.random() * 7) + 4; // 4 to 10 iterations
      setGameHashVerifTarget(targetIter);
      setGameHashVerifCurrent(0);
      const start = pseudoHash('signature_element_392');
      setGameHashVerifStartHash(start);
      setGameHashVerifCurrentHash(start);
      setGameHashVerifSolved(false);
      setGameFeedback('');
    } else if (levelObj.type === 'pipeline_puzzle') {
      const baseItems = [
        { id: '1', name: 'Raw Client Data Input', correctIndex: 0 },
        { id: '2', name: 'QUBO Algebraic Compiler', correctIndex: 1 },
        { id: '3', name: 'Ising Graph Embedder', correctIndex: 2 },
        { id: '4', name: 'QPU Spin Annealer Solver', correctIndex: 3 },
        { id: '5', name: 'Validator Checkpoint Attestation', correctIndex: 4 }
      ];
      // Shuffle them
      const scrambled = [...baseItems].sort(() => Math.random() - 0.5);
      setGamePipelineItems(scrambled);
      setGamePipelineSolved(false);
      setGameFeedback('');
    } else if (levelObj.type === 'canary_puzzle') {
      setGameCanaryCheckpoints([
        { height: 10842, secured: false },
        { height: 10843, secured: false },
        { height: 10844, secured: false },
        { height: 10845, secured: false }
      ]);
      setGameCanarySolved(false);
      setGameFeedback('');
    }
  };

  // Multiple Choice Submissions
  const submitOption = (optionKey) => {
    if (hasAnswered) return;
    setSelectedOption(optionKey);
    setHasAnswered(true);

    const currentLevel = activeCampaignLevels[currentLevelIndex];
    if (optionKey === currentLevel.correctKey) {
      setGameScore(prev => prev + 100);
      setGameFeedback(`Correct! ${currentLevel.explanation}`);
    } else {
      setGameFeedback(`Incorrect. The correct answer was option ${currentLevel.correctKey}. ${currentLevel.explanation}`);
    }
  };

  // Interactive Level Solver: WOTS+ Chain guessing
  const handleWotsPuzzleClick = (clickedIndex) => {
    if (gameWotsSolved) return;
    if (clickedIndex === gameWotsTargetDigit) {
      setGameWotsSolved(true);
      setGameScore(prev => prev + 100);
      setGameWotsFeedback(`Correct! Selecting index ${clickedIndex} represents hashing the base element ${clickedIndex} times.`);
      setHasAnswered(true);
    } else {
      setGameWotsFeedback(`Incorrect. That is hash depth ${clickedIndex}. We need depth ${gameWotsTargetDigit}. Try again!`);
    }
  };

  // Interactive Level Solver: Interlock steps
  const handleInterlockPuzzleStep = (expectedStep) => {
    if (gameInterlockSolved) return;
    if (expectedStep === gameInterlockStep) {
      const nextStep = gameInterlockStep + 1;
      setGameInterlockStep(nextStep);
      
      const messages = [
        'System: Locking Escrows... OK! [State: PROPOSED]',
        'System: Exchanging keys & starting Timelock... OK! [State: APPROVED]',
        'System: Revealing secrets & claiming funds... OK! [State: CLAIMED]'
      ];
      setGameInterlockLogs(prev => [...prev, messages[expectedStep]]);

      if (nextStep === 3) {
        setGameInterlockSolved(true);
        setGameScore(prev => prev + 100);
        setHasAnswered(true);
      }
    } else {
      setGameInterlockLogs(prev => [...prev, 'Error: Out of order! Execute the steps in strict chronological alignment.']);
    }
  };

  // Interactive Level Solver: Ising spin glass grid
  const toggleGameSpin = (idx) => {
    if (gameSpinsSolved) return;
    const nextSpins = [...gameSpins];
    nextSpins[idx] = nextSpins[idx] * -1;
    setGameSpins(nextSpins);

    const allUp = nextSpins.every(s => s === 1);
    const allDown = nextSpins.every(s => s === -1);
    if (allUp || allDown) {
      setGameSpinsSolved(true);
      setGameScore(prev => prev + 100);
      setHasAnswered(true);
    }
  };

  // New Quest Solvers
  const handleTokenomicsAdjust = (type, delta) => {
    if (gameTokenomicsSolved) return;
    if (type === 'lp') {
      setGameTokenomicsLP(prev => Math.max(0, Math.min(100, prev + delta)));
    } else if (type === 'val') {
      setGameTokenomicsVal(prev => Math.max(0, Math.min(100, prev + delta)));
    } else if (type === 'roy') {
      setGameTokenomicsRoy(prev => Math.max(0, Math.min(100, prev + delta)));
    }
  };

  const verifyTokenomics = () => {
    if (gameTokenomicsLP === 50 && gameTokenomicsVal === 30 && gameTokenomicsRoy === 20) {
      setGameTokenomicsSolved(true);
      setGameScore(prev => prev + 100);
      setGameFeedback('Excellent! Correct fee distribution. 50% LP Lock drives token scarcity, 30% Validator rewards secures the checkpoints, and 20% royalty incentivizes custom pipeline designers.');
      setHasAnswered(true);
    } else {
      const sum = gameTokenomicsLP + gameTokenomicsVal + gameTokenomicsRoy;
      setGameFeedback(`Incorrect allocation. Ensure LP = 50%, Validator = 30%, Royalty = 20% (Total: 100%). Your current allocation: LP=${gameTokenomicsLP}%, Validator=${gameTokenomicsVal}%, Royalty=${gameTokenomicsRoy}% (Sum: ${sum}%).`);
    }
  };

  const handleApplyHashIteration = () => {
    if (gameHashVerifSolved) return;
    const nextStep = gameHashVerifCurrent + 1;
    const nextHash = pseudoHash(gameHashVerifCurrentHash + `_verify_step_${nextStep}`);
    setGameHashVerifCurrent(nextStep);
    setGameHashVerifCurrentHash(nextHash);

    if (nextStep === gameHashVerifTarget) {
      setGameHashVerifSolved(true);
      setGameScore(prev => prev + 100);
      setGameFeedback(`Success! Applying the hash function exactly ${gameHashVerifTarget} times successfully reconstructed the target Public Key root! WOTS+ signature is validated.`);
      setHasAnswered(true);
    }
  };

  const movePipelineItem = (index, direction) => {
    if (gamePipelineSolved) return;
    const newItems = [...gamePipelineItems];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newItems.length) return;
    
    const temp = newItems[index];
    newItems[index] = newItems[targetIndex];
    newItems[targetIndex] = temp;
    setGamePipelineItems(newItems);
  };

  const verifyPipeline = () => {
    const isCorrect = gamePipelineItems.every((item, idx) => item.correctIndex === idx);
    if (isCorrect) {
      setGamePipelineSolved(true);
      setGameScore(prev => prev + 100);
      setGameFeedback('Perfect! You have arranged the Sinnet Reducer Pipeline compiler in the precise chronological sequence required to process atomic jobs on QPoW subnets.');
      setHasAnswered(true);
    } else {
      setGameFeedback('Flow mismatch! Client data must be compiled to QUBO, embedded as an Ising spin graph, solved via QPU quantum annealing, and finally attested by classical validators.');
    }
  };

  const toggleCanaryCheckpoint = (idx) => {
    if (gameCanarySolved) return;
    const updated = [...gameCanaryCheckpoints];
    updated[idx].secured = !updated[idx].secured;
    setGameCanaryCheckpoints(updated);

    const allSecured = updated.every(cp => cp.secured);
    if (allSecured) {
      setGameCanarySolved(true);
      setGameScore(prev => prev + 100);
      setGameFeedback('Outstanding! By deploying Canary Node sentinels on all four key block checkpoints, you successfully shielded the vault transactions against the 3-block host chain reorganization double-spend attack.');
      setHasAnswered(true);
    }
  };

  const proceedNextLevel = () => {
    if (currentLevelIndex < 9) {
      const nextIndex = currentLevelIndex + 1;
      setCurrentLevelIndex(nextIndex);
      setGameFeedback('');
      setSelectedOption(null);
      setHasAnswered(false);
      initializeLevelState(activeCampaignLevels[nextIndex]);
    } else {
      setGameState('victory');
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

          {/* 10-LEVEL RANDOM SHUFFLED HYBRID GAME TAB */}
          {activeTab === 'game' && (
            <div className="tab-content active">
              <div className="card">
                <h3 className="card-title">Quip Campaign: 10-Level Security & Optimization Mission</h3>
                <p className="card-subtitle">
                  Complete 10 randomized interactive levels containing Winternitz hash chain solving, atomic swap timeline syncing, Ising model alignment, and scrambled multiple-choice conceptual quizzes.
                </p>

                {gameState === 'idle' && (
                  <div style={{ textAlign: 'center', padding: '2rem 0' }}>
                    <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.35rem', marginBottom: '0.75rem' }}>Enter the Quantum Defense Force</h4>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 1.5rem auto', fontSize: '0.92rem' }}>
                      Work through 10 interactive levels mapping cryptography nodes, syncing atomic escrows, solving Ising spin variables, and deploying nominators.
                    </p>
                    <button className="btn btn-cyan" onClick={startCampaign}>Start Level 1</button>
                  </div>
                )}

                {gameState === 'playing' && activeCampaignLevels.length > 0 && (
                  <div style={{ animation: 'fadeIn 0.25s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                      <span className="badge badge-purple">
                        Level {currentLevelIndex + 1}/10: {activeCampaignLevels[currentLevelIndex].topic}
                      </span>
                      <span style={{ fontWeight: 'bold' }}>Score: {gameScore}</span>
                    </div>

                    {/* DYNAMIC LEVEL CONTENT RENDERER */}
                    
                    {/* TYPE 1: MULTIPLE CHOICE QUIZ (SHUFFLED) */}
                    {activeCampaignLevels[currentLevelIndex].type === 'quiz' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--text-primary)' }}>
                          {activeCampaignLevels[currentLevelIndex].question}
                        </h4>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem' }}>
                          {activeCampaignLevels[currentLevelIndex].options.map((opt) => {
                            const isSelected = selectedOption === opt.key;
                            const isCorrect = opt.isCorrect;
                            
                            let btnClass = '';
                            if (hasAnswered) {
                              if (isCorrect) btnClass = 'btn-cyan';
                              else if (isSelected) btnClass = 'btn-red';
                            } else if (isSelected) {
                              btnClass = 'btn-purple';
                            }

                            return (
                              <button
                                key={opt.key}
                                className={`btn ${btnClass}`}
                                style={{ justifyContent: 'flex-start', textAlign: 'left', width: '100%', padding: '1rem' }}
                                onClick={() => submitOption(opt.key)}
                                disabled={hasAnswered}
                              >
                                <strong>{opt.key})</strong> {opt.text}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* TYPE 2: INTERACTIVE WOTS+ CRYPTO PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'wots_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          WOTS+ Signature Generation Challenge
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          A transaction message requires signing hash index <strong style={{ color: 'var(--accent-purple)', fontSize: '1.1rem', fontFamily: 'var(--font-mono)' }}>"{gameWotsTargetDigit}"</strong>.
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-purple)', background: 'rgba(124, 58, 237, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> Click the exact node in the hash chain below representing hash depth iteration <strong>{gameWotsTargetDigit}</strong>.</p>
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', padding: '1rem 0.5rem', background: 'var(--bg-dark)', borderRadius: '8px', border: '1px solid var(--border-color)', margin: '1.5rem 0' }}>
                          {gameWotsChains.map((h, i) => (
                            <button
                              key={i}
                              className={`wots-node ${gameWotsSolved && i === gameWotsTargetDigit ? 'signed' : ''}`}
                              style={{ width: '40px', height: '40px', cursor: 'pointer', border: '1px solid var(--border-color)', flexShrink: 0 }}
                              onClick={() => handleWotsPuzzleClick(i)}
                              disabled={gameWotsSolved}
                            >
                              {i}
                            </button>
                          ))}
                        </div>

                        {gameWotsFeedback && (
                          <div style={{ padding: '0.75rem', background: 'var(--bg-dark)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.9rem', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '1rem' }}>
                            {gameWotsFeedback}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TYPE 3: INTERACTIVE INTERLOCK STATE SEQUENCE PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'interlock_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          Interlock Protocol Timeline Synchronization
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          Reconstruct the correct order of operations in the Interlock atomic swap state machine.
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-orange)', background: 'rgba(234, 88, 12, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> Click the stages in the correct chronological order: <strong>Propose</strong> (escrow lock), then <strong>Approve</strong> (rolling public keys timelocked), then <strong>Claim</strong> (revealing key to claim SOL & ETH).</p>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', margin: '1.5rem 0' }}>
                          <button className="btn" onClick={() => handleInterlockPuzzleStep(0)} disabled={gameInterlockStep >= 1}>1. Propose Lockup</button>
                          <button className="btn" onClick={() => handleInterlockPuzzleStep(1)} disabled={gameInterlockStep >= 2 || gameInterlockStep < 1}>2. Approve Commitments</button>
                          <button className="btn" onClick={() => handleInterlockPuzzleStep(2)} disabled={gameInterlockStep >= 3 || gameInterlockStep < 2}>3. Claim Assets</button>
                        </div>

                        <div className="terminal" style={{ marginBottom: '1.5rem' }}>
                          <div className="terminal-header">
                            <div className="terminal-dot dot-red"></div>
                            <div className="terminal-dot dot-yellow"></div>
                            <div className="terminal-dot dot-green"></div>
                            <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>interlock_sync.log</span>
                          </div>
                          <div className="terminal-body" style={{ height: '110px' }}>
                            {gameInterlockLogs.map((log, idx) => (
                              <div className="terminal-line" key={idx}>* {log}</div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* TYPE 4: INTERACTIVE QPOW SPIN ALIGNMENT PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'qpow_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          Quantum PoW Ground State Alignment Puzzle
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          Mine the block by finding the Hamiltonian ground state (minimum energy).
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-green)', background: 'rgba(22, 163, 74, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> Align the spins. Click the nodes in the grid below so that **all arrows point in the identical direction** (all ↑ UP or all ↓ DOWN).</p>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', margin: '2rem 0' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '70px 70px', gap: '0.75rem' }}>
                            {gameSpins.map((spin, idx) => (
                              <button
                                key={idx}
                                className={`qubo-node ${spin === 1 ? 'up' : 'down'}`}
                                style={{ height: '70px', width: '70px', fontSize: '1.8rem', cursor: 'pointer', border: '2px solid var(--border-color)' }}
                                onClick={() => toggleGameSpin(idx)}
                                disabled={gameSpinsSolved}
                              >
                                {spin === 1 ? '↑' : '↓'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {gameSpinsSolved && (
                          <div style={{ padding: '0.75rem', background: 'rgba(22, 163, 74, 0.08)', borderRadius: '6px', border: '1px solid var(--accent-green)', fontSize: '0.9rem', color: 'var(--accent-green)', textAlign: 'center', marginBottom: '1rem' }}>
                            Ground State Met! Block mined successfully.
                          </div>
                        )}
                      </div>
                    )}

                    {/* TYPE 5: INTERACTIVE TOKENOMICS PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'tokenomics_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          Quip Tokenomics Fee Distribution Challenge
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          Standard Quip transactions secure the ecosystem by allocating transaction fees into three key subsystems.
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-cyan)', background: 'rgba(2, 132, 199, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> Distribute exactly <strong>100%</strong> of the fees to match the standard protocol rules: <strong>50% LP buyback and lock</strong>, <strong>30% Validator rewards</strong>, and <strong>20% Algorithm designer royalties</strong>.</p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxWidth: '400px', margin: '0 auto 1.5rem auto' }}>
                          {/* LP allocation */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            <div>
                              <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>LP Lock Allocation</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Target: 50%</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', minWidth: '30px' }} onClick={() => handleTokenomicsAdjust('lp', -5)} disabled={gameTokenomicsSolved}>-</button>
                              <span style={{ fontFamily: 'var(--font-mono)', minWidth: '45px', textAlign: 'center', fontWeight: 'bold' }}>{gameTokenomicsLP}%</span>
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', minWidth: '30px' }} onClick={() => handleTokenomicsAdjust('lp', 5)} disabled={gameTokenomicsSolved}>+</button>
                            </div>
                          </div>

                          {/* Validator allocation */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            <div>
                              <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Validator Reward</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Target: 30%</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', minWidth: '30px' }} onClick={() => handleTokenomicsAdjust('val', -5)} disabled={gameTokenomicsSolved}>-</button>
                              <span style={{ fontFamily: 'var(--font-mono)', minWidth: '45px', textAlign: 'center', fontWeight: 'bold' }}>{gameTokenomicsVal}%</span>
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', minWidth: '30px' }} onClick={() => handleTokenomicsAdjust('val', 5)} disabled={gameTokenomicsSolved}>+</button>
                            </div>
                          </div>

                          {/* Royalty allocation */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                            <div>
                              <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Designer Royalty</div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Target: 20%</div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', minWidth: '30px' }} onClick={() => handleTokenomicsAdjust('roy', -5)} disabled={gameTokenomicsSolved}>-</button>
                              <span style={{ fontFamily: 'var(--font-mono)', minWidth: '45px', textAlign: 'center', fontWeight: 'bold' }}>{gameTokenomicsRoy}%</span>
                              <button className="btn" style={{ padding: '0.25rem 0.5rem', minWidth: '30px' }} onClick={() => handleTokenomicsAdjust('roy', 5)} disabled={gameTokenomicsSolved}>+</button>
                            </div>
                          </div>

                          <div style={{ textAlign: 'center', fontSize: '0.85rem', color: gameTokenomicsLP + gameTokenomicsVal + gameTokenomicsRoy === 100 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                            Total Sum: {gameTokenomicsLP + gameTokenomicsVal + gameTokenomicsRoy}% {gameTokenomicsLP + gameTokenomicsVal + gameTokenomicsRoy === 100 ? '(Perfect)' : '(Must equal 100%)'}
                          </div>

                          <button className="btn btn-cyan" onClick={verifyTokenomics} disabled={gameTokenomicsSolved} style={{ marginTop: '0.5rem' }}>
                            {gameTokenomicsSolved ? 'Allocation Verified' : 'Verify Allocation'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TYPE 6: INTERACTIVE WOTS+ VERIFICATION PATH PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'hash_verification_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          Post-Quantum WOTS+ Signature Verification Path
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          A signature node corresponds to a specific depth inside a Winternitz hash chain. To verify it, validators apply the hash function the remaining iterations up to the public key root.
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-purple)', background: 'rgba(124, 58, 237, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> Apply the cryptographic hash function exactly <strong>{gameHashVerifTarget}</strong> times to verify the signature node matches the committed public key root.</p>
                        </div>

                        <div className="terminal" style={{ maxWidth: '600px', margin: '0 auto 1.5rem auto' }}>
                          <div className="terminal-header">
                            <div className="terminal-dot dot-red"></div>
                            <div className="terminal-dot dot-yellow"></div>
                            <div className="terminal-dot dot-green"></div>
                            <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem', color: 'var(--text-muted)' }}>wots_verifier.exe</span>
                          </div>
                          <div className="terminal-body" style={{ height: '180px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '1rem' }}>
                            <div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>[Signature Node Hash]</div>
                              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', wordBreak: 'break-all', color: 'var(--accent-cyan)' }}>{gameHashVerifStartHash}</div>
                            </div>
                            <div style={{ margin: '0.5rem 0', borderLeft: '2px dashed var(--border-color)', paddingLeft: '0.75rem' }}>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Verification Progress: Hashed <strong style={{ color: 'var(--accent-purple)' }}>{gameHashVerifCurrent} / {gameHashVerifTarget}</strong> times</div>
                              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', wordBreak: 'break-all', color: 'var(--text-primary)' }}>{gameHashVerifCurrentHash}</div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>[Target Public Key Root]</div>
                              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', wordBreak: 'break-all', color: 'var(--accent-green)' }}>
                                {gameHashVerifSolved ? gameHashVerifCurrentHash : pseudoHash('sig_target_placeholder_hash_root')}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '1rem' }}>
                          <button className="btn btn-purple" onClick={handleApplyHashIteration} disabled={gameHashVerifSolved}>
                            Apply Hash Iteration (+1)
                          </button>
                          {gameHashVerifCurrent > 0 && !gameHashVerifSolved && (
                            <button className="btn" onClick={() => {
                              setGameHashVerifCurrent(0);
                              setGameHashVerifCurrentHash(gameHashVerifStartHash);
                            }}>
                              Reset Hashes
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* TYPE 7: INTERACTIVE SINNET PIPELINE PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'pipeline_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          Sinnet Subnet Compiler Pipeline Compilation
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          Industrial atomic compute jobs must compile client optimization models correctly to run on decentralized QPoW solver nodes.
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-orange)', background: 'rgba(234, 88, 12, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> Sort the compilation pipeline stages chronologically from top to bottom. Click the <strong>▲ Up</strong> and <strong>▼ Down</strong> buttons on the items to re-order them.</p>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '500px', margin: '0 auto 1.5rem auto' }}>
                          {gamePipelineItems.map((item, idx) => (
                            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '0.75rem 1rem', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                              <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>
                                <span style={{ color: 'var(--text-muted)', marginRight: '0.5rem', fontFamily: 'var(--font-mono)' }}>#{idx + 1}</span>
                                {item.name}
                              </span>
                              <div style={{ display: 'flex', gap: '0.35rem' }}>
                                <button className="btn" style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }} onClick={() => movePipelineItem(idx, -1)} disabled={idx === 0 || gamePipelineSolved}>▲ Up</button>
                                <button className="btn" style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }} onClick={() => movePipelineItem(idx, 1)} disabled={idx === gamePipelineItems.length - 1 || gamePipelineSolved}>▼ Down</button>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center' }}>
                          <button className="btn btn-cyan" onClick={verifyPipeline} disabled={gamePipelineSolved}>
                            {gamePipelineSolved ? 'Pipeline Order Verified' : 'Verify Compilation Sequence'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* TYPE 8: INTERACTIVE CANARY Sentinel PUZZLE */}
                    {activeCampaignLevels[currentLevelIndex].type === 'canary_puzzle' && (
                      <div>
                        <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.1rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                          Canary Sentinel Reorganization Defense Shield
                        </h4>
                        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
                          Canary Node light clients defend rolling vault accounts by scanning host chains and committing strict checkpoints to prevent rolling-key double spends during branch reorganizations.
                        </p>

                        <div className="info-box" style={{ borderColor: 'var(--accent-green)', background: 'rgba(22, 163, 74, 0.02)', marginBottom: '1.5rem' }}>
                          <p><strong>Mission:</strong> An active 3-block reorg shadow fork is detected! Deploy <strong>Canary Sentinel nodes</strong> on all four target block checkpoints immediately to secure the transactions.</p>
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap', margin: '2rem 0' }}>
                          {gameCanaryCheckpoints.map((cp, idx) => (
                            <div
                              key={cp.height}
                              style={{
                                border: '1px solid',
                                borderColor: cp.secured ? 'var(--accent-green)' : 'var(--border-color)',
                                padding: '1rem',
                                borderRadius: '8px',
                                textAlign: 'center',
                                width: '120px',
                                background: cp.secured ? 'rgba(22, 163, 74, 0.04)' : 'var(--bg-dark)',
                                transition: 'all 0.25s ease'
                              }}
                            >
                              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>BLOCK</div>
                              <div style={{ fontWeight: 'bold', fontSize: '1rem', margin: '0.25rem 0', fontFamily: 'var(--font-mono)' }}>#{cp.height}</div>
                              <button
                                className={`btn ${cp.secured ? 'btn-green' : ''}`}
                                style={{ padding: '0.35rem 0.5rem', fontSize: '0.78rem', width: '100%', marginTop: '0.5rem' }}
                                onClick={() => toggleCanaryCheckpoint(idx)}
                                disabled={gameCanarySolved}
                              >
                                {cp.secured ? 'Secured' : 'Secure Block'}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {gameFeedback && (
                      <div style={{ padding: '1rem', background: 'var(--bg-dark)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1.5rem', textAlign: 'center' }}>
                        {gameFeedback}
                      </div>
                    )}

                    {hasAnswered && (
                      <div style={{ display: 'flex', justifyContent: 'center' }}>
                        <button className="btn btn-cyan" onClick={proceedNextLevel}>
                          {currentLevelIndex === 9 ? 'Complete Campaign' : 'Proceed to Next Level'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {gameState === 'victory' && (
                  <div style={{ textAlign: 'center', padding: '2rem 0', animation: 'fadeIn 0.3s ease-out' }}>
                    <h4 style={{ fontFamily: 'var(--font-header)', fontSize: '1.6rem', marginBottom: '0.75rem', color: 'var(--accent-green)' }}>Quantum Defense Specialist Certified!</h4>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: '550px', margin: '0 auto 1.5rem auto', fontSize: '0.95rem' }}>
                      Outstanding! You completed all 10 randomized levels of the QuipEdu campaign, scoring <strong style={{ color: 'var(--text-primary)' }}>{gameScore} points</strong>.
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                      <button className="btn btn-cyan" onClick={startCampaign}>Play New Shuffled Game</button>
                      <button className="btn" onClick={() => setActiveTab('overview')}>Explore Platform Docs</button>
                    </div>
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
