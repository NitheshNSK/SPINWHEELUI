import React, { useState } from 'react';
import HeaderBar from '../components/HeaderBar';
import BottomNav from '../components/BottomNav';
import LuckySpinWheel from '../components/LuckySpinWheel';
import ChipPurchase from '../components/ChipPurchase';
import DailyClaim from '../components/DailyClaim';

type Tab = 'spin' | 'purchase' | 'claim';

const GameDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('spin');

  const renderTabContent = () => {
    switch (activeTab) {
      case 'spin':
        return <LuckySpinWheel />;
      case 'purchase':
        return <ChipPurchase />;
      case 'claim':
        return <DailyClaim />;
      default:
        return <LuckySpinWheel />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#090a15] to-[#090a15] text-white pb-16">
      <HeaderBar />
      
      {/* Tab Navigation */}
      <div className="sticky top-0 z-40 bg-[#090a15]/90 backdrop-blur-sm border-b border-gray-800">
        <div className="flex justify-center px-4 py-3">
          <div className="flex bg-slate-800 rounded-lg p-1 gap-1">
            <button
              onClick={() => setActiveTab('spin')}
              className={`px-4 py-2 rounded-md font-bold text-sm transition-all ${
                activeTab === 'spin'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
            >
              🎰 Spin Wheel
            </button>
            <button
              onClick={() => setActiveTab('purchase')}
              className={`px-4 py-2 rounded-md font-bold text-sm transition-all ${
                activeTab === 'purchase'
                  ? 'bg-green-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
            >
              💰 Buy Chips
            </button>
            <button
              onClick={() => setActiveTab('claim')}
              className={`px-4 py-2 rounded-md font-bold text-sm transition-all ${
                activeTab === 'claim'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
              }`}
            >
              🎁 Daily Claim
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="pt-4">
        {renderTabContent()}
      </div>

      <BottomNav />
    </div>
  );
};

export default GameDashboard;
