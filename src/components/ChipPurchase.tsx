import React, { useState, useEffect } from 'react';
import socket from '../socket';
import useAuthStore from '../stores/useAuthStore';
import toast from 'react-hot-toast';

interface ChipPackage {
  name: string;
  drishtiCost: number;
  chipReward: number;
  description?: string;
}

interface PurchaseOrder {
  purchaseId: string;
  package: ChipPackage;
  drishtiRequired: number;
  chipsToReceive: number;
  adminWallet: string;
}

const ChipPurchase: React.FC = () => {
  const [packages, setPackages] = useState<ChipPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [purchaseOrder, setPurchaseOrder] = useState<PurchaseOrder | null>(null);
  const [transactionHash, setTransactionHash] = useState('');
  
  const { token } = useAuthStore();

  useEffect(() => {
    if (!token) return;

    // Fetch available packages
    socket.emit('get_chip_packages');
    
    // Socket listeners
    socket.on('chip_packages', handlePackagesReceived);
    socket.on('purchase_order_created', handleOrderCreated);
    socket.on('purchase_completed', handlePurchaseCompleted);
    socket.on('error', handleError);

    return () => {
      socket.off('chip_packages', handlePackagesReceived);
      socket.off('purchase_order_created', handleOrderCreated);
      socket.off('purchase_completed', handlePurchaseCompleted);
      socket.off('error', handleError);
    };
  }, [token]);

  const handlePackagesReceived = (data: { packages: ChipPackage[] }) => {
    setPackages(data.packages);
  };

  const handleOrderCreated = (order: PurchaseOrder) => {
    setPurchaseOrder(order);
    setIsLoading(false);
    toast.success(`Purchase order created! Send ${order.drishtiRequired} DRISHTI to the admin wallet.`);
  };

  const handlePurchaseCompleted = (data: { success: boolean; newChipBalance: number; chipsAdded: number }) => {
    if (data.success) {
      toast.success(`🎉 Purchase completed! You received ${data.chipsAdded} chips!`);
      setPurchaseOrder(null);
      setTransactionHash('');
      setSelectedPackage(null);
    }
    setIsLoading(false);
  };

  const handleError = (error: { message: string }) => {
    setIsLoading(false);
    toast.error(error.message);
  };

  const createPurchaseOrder = (packageIndex: number) => {
    if (!token) return;
    
    setIsLoading(true);
    setSelectedPackage(packageIndex);
    
    socket.emit('create_purchase_order', {
      token,
      packageIndex
    });
  };

  const completePurchase = () => {
    if (!purchaseOrder || !transactionHash.trim()) {
      toast.error('Please enter a valid transaction hash');
      return;
    }

    setIsLoading(true);
    
    socket.emit('complete_purchase', {
      purchaseId: purchaseOrder.purchaseId,
      transactionHash: transactionHash.trim()
    });
  };

  const copyWalletAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast.success('Wallet address copied to clipboard!');
  };

  if (purchaseOrder) {
    return (
      <div className="max-w-lg mx-auto p-4">
        <div className="bg-slate-800 rounded-xl p-6">
          <h2 className="text-2xl font-bold text-center mb-6">Complete Purchase</h2>
          
          <div className="bg-blue-900/30 border border-blue-500 rounded-lg p-4 mb-6">
            <h3 className="font-bold text-blue-300 mb-2">Step 1: Send DRISHTI Tokens</h3>
            <p className="text-sm text-gray-300 mb-3">
              Send exactly <span className="font-bold text-yellow-400">{purchaseOrder.drishtiRequired} DRISHTI</span> to:
            </p>
            <div className="bg-gray-700 p-3 rounded-lg mb-3">
              <p className="text-xs text-gray-400 mb-1">Admin Wallet:</p>
              <div className="flex items-center gap-2">
                <code className="text-sm text-white flex-1 break-all">
                  {purchaseOrder.adminWallet}
                </code>
                <button
                  onClick={() => copyWalletAddress(purchaseOrder.adminWallet)}
                  className="px-2 py-1 bg-blue-600 hover:bg-blue-700 rounded text-xs"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>

          <div className="bg-green-900/30 border border-green-500 rounded-lg p-4 mb-6">
            <h3 className="font-bold text-green-300 mb-2">Step 2: Enter Transaction Hash</h3>
            <input
              type="text"
              value={transactionHash}
              onChange={(e) => setTransactionHash(e.target.value)}
              placeholder="Enter transaction hash here..."
              className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400"
            />
          </div>

          <div className="bg-purple-900/30 border border-purple-500 rounded-lg p-4 mb-6">
            <h3 className="font-bold text-purple-300 mb-2">You Will Receive:</h3>
            <div className="text-center">
              <div className="text-3xl font-bold text-yellow-400">
                {purchaseOrder.chipsToReceive.toLocaleString()} Chips
              </div>
              <div className="text-sm text-gray-300">
                From {purchaseOrder.package.name}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => {
                setPurchaseOrder(null);
                setTransactionHash('');
                setSelectedPackage(null);
              }}
              className="flex-1 px-4 py-3 bg-gray-600 hover:bg-gray-700 rounded-lg font-bold"
            >
              Cancel
            </button>
            <button
              onClick={completePurchase}
              disabled={isLoading || !transactionHash.trim()}
              className="flex-1 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-bold"
            >
              {isLoading ? 'Verifying...' : 'Complete Purchase'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">Buy Chips</h2>
        <p className="text-gray-300">Purchase chips with DRISHTI tokens to play the spin wheel</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {packages.map((pkg, index) => (
          <div
            key={index}
            className="bg-slate-800 rounded-xl p-6 border-2 border-transparent hover:border-blue-500 transition-all"
          >
            <div className="text-center mb-4">
              <h3 className="text-xl font-bold mb-2">{pkg.name}</h3>
              {pkg.description && (
                <p className="text-sm text-gray-400 mb-3">{pkg.description}</p>
              )}
            </div>

            <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-lg p-4 mb-4">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300">Cost:</span>
                <span className="text-xl font-bold text-blue-400">
                  {pkg.drishtiCost} DRISHTI
                </span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-300">You Get:</span>
                <span className="text-xl font-bold text-yellow-400">
                  {pkg.chipReward.toLocaleString()} Chips
                </span>
              </div>
              {pkg.chipReward > pkg.drishtiCost && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-300">Bonus:</span>
                  <span className="text-lg font-bold text-green-400">
                    +{pkg.chipReward - pkg.drishtiCost} Extra Chips!
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={() => createPurchaseOrder(index)}
              disabled={isLoading}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 rounded-lg font-bold transition-all"
            >
              {isLoading && selectedPackage === index ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating Order...
                </span>
              ) : (
                `Buy ${pkg.name}`
              )}
            </button>
          </div>
        ))}
      </div>

      {packages.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">Loading chip packages...</div>
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      )}
    </div>
  );
};

export default ChipPurchase;
