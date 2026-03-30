// src/pages/worker/PayoutHistory.jsx — Worker payout history page
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchMyPayouts } from '../../redux/slices/claimSlice';
import { formatCurrency, formatDate, formatTriggerType } from '../../utils/formatters';
import { PAYOUT_STATUS_LABELS } from '../../utils/constants';

export default function PayoutHistory() {
  const dispatch = useDispatch();
  const { claims, loading } = useSelector((s) => s.claim);

  useEffect(() => { dispatch(fetchMyPayouts()); }, [dispatch]);

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <h1 className="text-2xl font-bold text-white mb-6">💰 Payout History</h1>
      <p className="text-slate-400 text-sm mb-6">All payouts are auto-triggered by disruption events. No manual filing needed.</p>

      {loading && <p className="text-slate-400 text-center">Loading…</p>}
      {!loading && claims.length === 0 && (
        <div className="card text-center py-8">
          <p className="text-slate-400">No payouts yet. Stay covered! 🛡️</p>
        </div>
      )}

      {claims.map((c) => {
        const statusInfo = PAYOUT_STATUS_LABELS[c.status] || {};
        return (
          <div key={c._id} className="card mb-4">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="font-semibold text-white">{formatTriggerType(c.trigger?.type)}</p>
                <p className="text-slate-400 text-xs">{formatDate(c.createdAt)}</p>
              </div>
              <span className={statusInfo.style}>{statusInfo.label}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-700">
              <p className="text-slate-400 text-sm">Policy: {c.policy?.tier}</p>
              <p className="text-xl font-bold text-orange-400">{formatCurrency(c.amountDue)}</p>
            </div>
            {c.fraudBlocked && (
              <p className="text-red-400 text-xs mt-2">⚠️ Flagged for security review</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
