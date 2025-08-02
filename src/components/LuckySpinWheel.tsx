import React, { useRef, useState, useEffect } from "react";
import socket from "../socket";
import useAuthStore from "../stores/useAuthStore";
import { useUserStore } from "../stores/useUserStore";
import toast from "react-hot-toast";

type Segment = {
  color: "green" | "red" | "blue";
  multiplier: number;
  startAngle: number;
  endAngle: number;
  id: number;
};

interface SpinResult {
  betAmount: number;
  selectedSegments: string[];
  resultSegment: string;
  resultMultiplier: number;
  segmentIndex: number;
  isWin: boolean;
  winAmount: number;
  netGain: number;
  serverSeed: string;
  clientSeed: string;
  nonce: number;
  dailySpinCount: number;
}

interface UserStats {
  chipBalance: number;
  dailySpins: number;
  dailyLimit: number;
  spinsRemaining: number;
}

const SEGMENT_COLORS: Record<string, string> = {
  green: "#10b981",
  red: "#ef4444",
  blue: "#3b82f6",
};

const LuckySpinWheel: React.FC = () => {
  const wheelRef = useRef<HTMLDivElement>(null);
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [chipBalance, setChipBalance] = useState(0);
  const [spinStats, setSpinStats] = useState<UserStats | null>(null);
  const [betAmount, setBetAmount] = useState(10);
  const [selectedSegments, setSelectedSegments] = useState<string[]>(['red', 'blue']);
  const [spinHistory, setSpinHistory] = useState<SpinResult[]>([]);
  
  const { token } = useAuthStore();
  const { profile, updateProfileStats } = useUserStore();

  // Static segment layout: G-R-B-R-B-R...
  const segments: Segment[] = (() => {
    const colors = ["green"];
    for (let i = 1; i < 15; i++) {
      colors.push(i % 2 === 1 ? "red" : "blue");
    }

    return colors.map((color, i) => ({
      color: color as Segment["color"],
      multiplier: color === "green" ? 14 : color === "red" ? 3 : 2,
      startAngle: i * 24,
      endAngle: (i + 1) * 24,
      id: i,
    }));
  })();

  // Initialize socket listeners and fetch user stats
  useEffect(() => {
    if (!token) return;

    // Fetch spin status and chip balance
    fetchSpinStatus();
    fetchChipPackages();
    
    // Socket event listeners
    socket.on('spin_result', handleSpinResult);
    socket.on('error', handleError);
    socket.on('spin_history', handleSpinHistory);
    
    return () => {
      socket.off('spin_result', handleSpinResult);
      socket.off('error', handleError);
      socket.off('spin_history', handleSpinHistory);
    };
  }, [token]);

  const fetchSpinStatus = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/spinwheel/status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (data.success) {
        setSpinStats(data);
        setChipBalance(data.chipBalance);
      }
    } catch (error) {
      console.error('Error fetching spin status:', error);
    }
  };

  const fetchChipPackages = () => {
    socket.emit('get_chip_packages');
  };

  const fetchSpinHistory = () => {
    socket.emit('get_spin_history', { token, limit: 5 });
  };

  const handleSpinResult = (data: { result: SpinResult; newChipBalance: number }) => {
    const { result, newChipBalance } = data;
    setIsSpinning(false);
    setChipBalance(newChipBalance);
    
    // Update user store with new chip balance
    updateProfileStats({ chipBalance: newChipBalance });
    
    // Animate wheel to result
    animateWheelToResult(result.segmentIndex);
    
    // Update UI with result
    if (result.isWin) {
      toast.success(`🎉 You won ${result.winAmount} chips! (${result.resultMultiplier}x)`);
    } else {
      toast.error(`😔 You lost ${result.betAmount} chips. Better luck next time!`);
    }
    
    // Update spin stats
    fetchSpinStatus();
    fetchSpinHistory();
  };

  const handleError = (error: { message: string }) => {
    setIsSpinning(false);
    toast.error(error.message);
  };

  const handleSpinHistory = (data: { history: SpinResult[] }) => {
    setSpinHistory(data.history);
  };

  const animateWheelToResult = (segmentIndex: number) => {
    if (!wheelRef.current) return;
    
    const targetAngle = segmentIndex * 24 + 12; // Center of segment
    const baseSpins = 5;
    const finalRotation = 360 * baseSpins - targetAngle;
    
    // Reset wheel
    wheelRef.current.style.transition = "none";
    wheelRef.current.style.transform = `rotate(0deg)`;
    wheelRef.current.offsetHeight; // Force reflow
    
    // Animate to result
    wheelRef.current.style.transition = "transform 4s cubic-bezier(0.23, 1, 0.32, 1)";
    wheelRef.current.style.transform = `rotate(${finalRotation}deg)`;
    
    // Reset after animation
    setTimeout(() => {
      if (wheelRef.current) {
        wheelRef.current.style.transition = "none";
        wheelRef.current.style.transform = `rotate(0deg)`;
      }
    }, 4500);
  };

  const spinWheel = () => {
    if (isSpinning || !token) return;
    
    if (chipBalance < betAmount) {
      toast.error('Insufficient chip balance!');
      return;
    }
    
    if (spinStats && spinStats.spinsRemaining <= 0) {
      toast.error('Daily spin limit reached!');
      return;
    }

    setIsSpinning(true);

    // Emit socket event with wheelId (assuming default wheel has ID 'main')
    socket.emit('spin_wheel', {
      token,
      wheelId: 'main', // Add the required wheelId
      betAmount,
      selectedSegments,
      clientSeed: Math.random().toString(36).substring(7)
    });
  };

  const toggleSegmentSelection = (color: string) => {
    if (selectedSegments.includes(color)) {
      setSelectedSegments(selectedSegments.filter(c => c !== color));
    } else {
      setSelectedSegments([...selectedSegments, color]);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 p-4">
      {/* User Stats */}
      <div className="w-full max-w-lg bg-slate-800 rounded-xl p-4 text-center">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-300">Chip Balance</p>
            <p className="text-2xl font-bold text-yellow-400">{chipBalance.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-sm text-gray-300">Spins Left</p>
            <p className="text-2xl font-bold text-blue-400">
              {spinStats ? `${spinStats.spinsRemaining}/${spinStats.dailyLimit}` : '...'}
            </p>
          </div>
        </div>
      </div>

      {/* Segment Selection */}
      <div className="w-full max-w-lg bg-slate-800 rounded-xl p-4">
        <h3 className="text-lg font-bold mb-3 text-center">Select Segments to Bet On</h3>
        <div className="grid grid-cols-3 gap-3">
          {['green', 'red', 'blue'].map((color) => {
            const multiplier = color === 'green' ? 14 : color === 'red' ? 3 : 2;
            const isSelected = selectedSegments.includes(color);
            return (
              <button
                key={color}
                onClick={() => toggleSegmentSelection(color)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  isSelected
                    ? `border-${color === 'green' ? 'green' : color === 'red' ? 'red' : 'blue'}-400 bg-${color === 'green' ? 'green' : color === 'red' ? 'red' : 'blue'}-500/20`
                    : 'border-gray-600 bg-gray-700 hover:bg-gray-600'
                }`}
                style={{
                  borderColor: isSelected ? SEGMENT_COLORS[color] : '#4B5563',
                  backgroundColor: isSelected ? `${SEGMENT_COLORS[color]}30` : '#374151'
                }}
              >
                <div className="text-center">
                  <div className="text-lg font-bold capitalize">{color}</div>
                  <div className="text-sm opacity-75">{multiplier}x</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bet Amount */}
      <div className="w-full max-w-lg bg-slate-800 rounded-xl p-4">
        <h3 className="text-lg font-bold mb-3 text-center">Bet Amount</h3>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setBetAmount(Math.max(10, betAmount - 10))}
            className="px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg font-bold"
          >
            -10
          </button>
          <input
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(Math.max(10, parseInt(e.target.value) || 10))}
            className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-center font-bold text-xl"
            min="10"
            max={chipBalance}
          />
          <button
            onClick={() => setBetAmount(Math.min(chipBalance, betAmount + 10))}
            className="px-3 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-bold"
          >
            +10
          </button>
        </div>
        <div className="flex gap-2 mt-3">
          {[25, 50, 100, 250].map((amount) => (
            <button
              key={amount}
              onClick={() => setBetAmount(Math.min(chipBalance, amount))}
              disabled={chipBalance < amount}
              className="flex-1 px-2 py-1 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 rounded text-sm"
            >
              {amount}
            </button>
          ))}
        </div>
      </div>

      {/* Spin Wheel */}
      <div className="relative">
        {/* Arrow */}
        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 rotate-180 z-30">
          <div className="w-0 h-0 border-l-[12px] border-r-[12px] border-b-[20px] border-transparent border-b-red-500 drop-shadow-md" />
        </div>

        {/* Wheel */}
        <div
          ref={wheelRef}
          className="relative w-80 h-80 rounded-full border-[6px] border-white shadow-2xl"
          style={{
            background: `conic-gradient(${segments
              .map(
                (seg) =>
                  `${SEGMENT_COLORS[seg.color]} ${seg.startAngle}deg ${
                    seg.endAngle
                  }deg`
              )
              .join(", ")})`,
          }}
        >
          {/* Segment dividers */}
          {segments.map((seg, i) => (
            <div
              key={i}
              className="absolute w-full h-full"
              style={{
                transform: `rotate(${seg.startAngle}deg)`,
                transformOrigin: "center",
              }}
            >
              <div className="absolute w-[2px] h-1/2 bg-white/60 left-1/2 transform -translate-x-1/2 top-0" />
            </div>
          ))}
          
          {/* Multiplier labels */}
          {segments.map((seg, i) => (
            <div
              key={`label-${i}`}
              className="absolute w-full h-full flex items-center justify-center"
              style={{
                transform: `rotate(${seg.startAngle + 12}deg)`,
                transformOrigin: "center",
              }}
            >
              <div 
                className="text-white font-bold text-sm transform -rotate-90"
                style={{
                  marginTop: "-120px",
                  transform: `rotate(${-(seg.startAngle + 12)}deg)`
                }}
              >
                {seg.multiplier}x
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Spin Button */}
      <button
        onClick={spinWheel}
        disabled={isSpinning || selectedSegments.length === 0 || chipBalance < betAmount}
        className={`px-12 py-4 rounded-xl font-bold text-xl transition-all transform ${
          isSpinning || selectedSegments.length === 0 || chipBalance < betAmount
            ? "bg-gray-600 cursor-not-allowed scale-95"
            : "bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-blue-500/40 hover:scale-105"
        }`}
      >
        {isSpinning ? (
          <span className="flex items-center gap-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            SPINNING...
          </span>
        ) : (
          `SPIN (${betAmount} chips)`
        )}
      </button>

      {selectedSegments.length === 0 && (
        <p className="text-red-400 text-sm text-center max-w-xs">
          Please select at least one segment to bet on
        </p>
      )}

      {/* Recent Spins */}
      {spinHistory.length > 0 && (
        <div className="w-full max-w-lg bg-slate-800 rounded-xl p-4">
          <h3 className="text-lg font-bold mb-3 text-center">Recent Spins</h3>
          <div className="space-y-2">
            {spinHistory.slice(0, 3).map((spin, i) => (
              <div key={i} className="flex justify-between items-center p-2 bg-gray-700 rounded-lg text-sm">
                <div>
                  <span className="capitalize font-medium" style={{color: SEGMENT_COLORS[spin.resultSegment]}}>
                    {spin.resultSegment}
                  </span>
                  <span className="ml-2 text-gray-300">{spin.resultMultiplier}x</span>
                </div>
                <div className={`font-bold ${spin.isWin ? 'text-green-400' : 'text-red-400'}`}>
                  {spin.isWin ? '+' : '-'}{Math.abs(spin.netGain)} chips
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default LuckySpinWheel;
