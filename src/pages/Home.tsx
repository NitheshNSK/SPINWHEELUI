import React, { useEffect } from 'react';
import HeaderBar from '../components/HeaderBar';
import BottomNav from '../components/BottomNav';
import { useSearchParams } from 'react-router-dom';
import { useReferralStore } from '../stores/referralStore';
import LuckySpinWheel from '../components/LuckySpinWheel';


const Home = () => {
  const [searchParams] = useSearchParams();
  const setReferral = useReferralStore((state) => state.setReferralCode);

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) {
      setReferral(ref);
    }
  }, [searchParams]);
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#090a15] to-[#090a15] text-white pb-16">
      <HeaderBar />
      <LuckySpinWheel/>
      <BottomNav />
    </div>
  );
};

export default Home;
