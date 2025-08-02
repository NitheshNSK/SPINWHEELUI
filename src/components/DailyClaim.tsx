import React, { useState, useEffect } from 'react';
import socket from '../socket';
import useAuthStore from '../stores/useAuthStore';
import toast from 'react-hot-toast';

interface DailyClaimStatus {
  canClaim: boolean;
  claimedToday: boolean;
  streak: number;
  nextClaimIn: number;
  baseReward: number;
  streakBonus: number;
  totalReward: number;
}

const DailyClaim: React.FC = () => {
  const [claimStatus, setClaimStatus] = useState<DailyClaimStatus | null>(null);
  const [isClaiming, setIsClaiming] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');
  
  const { token } = useAuthStore();

  useEffect(() => {
    if (!token) return;

    // Fetch claim status
    socket.emit('get_daily_claim_status', { token });
    
    // Socket listeners
    socket.on('daily_claim_status', handleClaimStatus);
    socket.on('daily_claim_success', handleClaimSuccess);
    socket.on('error', handleError);

    return () => {
      socket.off('daily_claim_status', handleClaimStatus);
      socket.off('daily_claim_success', handleClaimSuccess);
      socket.off('error', handleError);
    };
  }, [token]);

  // Update countdown timer
  useEffect(() => {
    if (!claimStatus || claimStatus.canClaim) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const nextClaim = now + (claimStatus.nextClaimIn * 1000);
      const diff = nextClaim - now;

      if (diff <= 0) {
        setTimeRemaining('00:00:00');
        // Refresh status when countdown reaches zero
        socket.emit('get_daily_claim_status', { token });
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        setTimeRemaining(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [claimStatus, token]);

  const handleClaimStatus = (data: { status: DailyClaimStatus }) => {
    setClaimStatus(data.status);
  };

  const handleClaimSuccess = (data: { reward: number; streak: number; newChipBalance: number }) => {
    setIsClaiming(false);
    toast.success(`🎉 Daily reward claimed! +${data.reward} chips (${data.streak} day streak)`);
    
    // Refresh status
    socket.emit('get_daily_claim_status', { token });
  };

  const handleError = (error: { message: string }) => {
    setIsClaiming(false);
    toast.error(error.message);
  };

  const claimDailyReward = () => {
    if (!token || !claimStatus?.canClaim || isClaiming) return;
    
    setIsClaiming(true);
    socket.emit('claim_daily_reward', { token });
  };

  if (!claimStatus) {
    return (
      <div className="max-w-lg mx-auto p-4">
        <div className="bg-slate-800 rounded-xl p-6 text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-300">Loading daily claim status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto p-4">
      <div className="bg-slate-800 rounded-xl p-6">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold mb-2">Daily Reward</h2>
          <p className="text-gray-300">Claim your daily chips and build your streak!</p>
        </div>

        {/* Streak Display */}
        <div className="bg-gradient-to-r from-purple-900/30 to-blue-900/30 rounded-lg p-4 mb-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-yellow-400 mb-2">
              🔥 {claimStatus.streak} Day Streak
            </div>
            <div className="text-sm text-gray-300">
              Keep claiming daily to maintain your streak!
            </div>
          </div>
        </div>

        {/* Reward Breakdown */}
        <div className="bg-gray-700/50 rounded-lg p-4 mb-6">
          <h3 className="font-bold text-gray-200 mb-3">Today's Reward</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-300">Base Reward:</span>
              <span className="text-white font-bold">+{claimStatus.baseReward} chips</span>
            </div>
            {claimStatus.streakBonus > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-300">Streak Bonus:</span>
                <span className="text-green-400 font-bold">+{claimStatus.streakBonus} chips</span>
              </div>
            )}
            <div className="border-t border-gray-600 pt-2 mt-2">
              <div className="flex justify-between">
                <span className="text-white font-bold">Total:</span>
                <span className="text-yellow-400 font-bold text-lg">+{claimStatus.totalReward} chips</span>
              </div>
            </div>
          </div>
        </div>

        {/* Claim Button or Countdown */}
        {claimStatus.canClaim ? (
          <button
            onClick={claimDailyReward}
            disabled={isClaiming}
            className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 disabled:from-gray-600 disabled:to-gray-700 rounded-lg font-bold text-xl transition-all"
          >
            {isClaiming ? (
              <span className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Claiming...
              </span>
            ) : (
              `Claim ${claimStatus.totalReward} Chips`
            )}
          </button>
        ) : (
          <div className="text-center">
            {claimStatus.claimedToday ? (
              <div className="bg-green-900/30 border border-green-500 rounded-lg p-4">
                <div className="text-green-300 font-bold mb-2">✅ Already Claimed Today</div>
                <div className="text-gray-300 text-sm">Come back tomorrow for your next reward!</div>
                {timeRemaining && (
                  <div className="text-2xl font-mono font-bold text-blue-400 mt-3">
                    {timeRemaining}
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-orange-900/30 border border-orange-500 rounded-lg p-4">
                <div className="text-orange-300 font-bold mb-2">⏰ Not Ready Yet</div>
                <div className="text-gray-300 text-sm mb-3">Next claim available in:</div>
                <div className="text-2xl font-mono font-bold text-blue-400">
                  {timeRemaining}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Streak Information */}
        <div className="mt-6 text-center text-sm text-gray-400">
          <p>💡 Tip: Claim daily to increase your streak bonus!</p>
          {claimStatus.streak >= 7 && (
            <p className="text-yellow-400 font-bold mt-1">
              🏆 Week streak achieved! You're on fire!
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DailyClaim;
