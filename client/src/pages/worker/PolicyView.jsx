// src/pages/worker/PolicyView.jsx — Policy purchase and management page
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { fetchTiers, fetchMyPolicies } from '../../redux/slices/policySlice';
import { purchasePolicyAPI } from '../../api/policy';
import { formatCurrency, formatDate } from '../../utils/formatters';

export default function PolicyView() {
  const dispatch  = useDispatch();
  const { tiers, policies } = useSelector((s) => s.policy);

  useEffect(() => {
    dispatch(fetchTiers());
    dispatch(fetchMyPolicies());
  }, [dispatch]);

  /** handleBuy — Triggers policy purchase for selected tier */
  const handleBuy = async (tier) => {
    try {
      await purchasePolicyAPI({ tier });
      toast.success(`${tier} policy activated! 🛡️`);
      dispatch(fetchMyPolicies());
    } catch (err) {
      toast.error(err.response?.data?.message || 'Purchase failed');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <h1 className="text-2xl font-bold text-white mb-2">Choose Your Plan</h1>
      <p className="text-slate-400 text-sm mb-6">Weekly income protection for gig workers. Income loss only.</p>

      {/* Tier Cards */}
      <div className="grid gap-4 mb-8">
        {tiers.map((t) => (
          <div key={t.tier} className="card border-slate-600 hover:border-orange-500 transition">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-white">{t.label}</h2>
                <p className="text-slate-400 text-sm">Income cap: {formatCurrency(t.incomeCap)}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-orange-400">{formatCurrency(t.weeklyPremium)}</p>
                <p className="text-slate-400 text-xs">per week</p>
              </div>
            </div>
            <button onClick={() => handleBuy(t.tier)} className="btn-primary w-full mt-4 text-sm">
              Activate {t.label}
            </button>
          </div>
        ))}
      </div>

      {/* History */}
      <h2 className="text-white font-semibold mb-3">Policy History</h2>
      {policies.map((p) => (
        <div key={p._id} className="card mb-3">
          <div className="flex justify-between">
            <div>
              <p className="font-medium text-white">{p.tier}</p>
              <p className="text-slate-400 text-xs">{formatDate(p.startDate)} — {formatDate(p.endDate)}</p>
            </div>
            <span className={p.status === 'ACTIVE' ? 'badge-green' : 'badge-yellow'}>{p.status}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
