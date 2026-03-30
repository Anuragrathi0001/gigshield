// src/pages/worker/Dashboard.jsx — Worker Dashboard

import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchMyPolicies } from '../../redux/slices/policySlice';
import { fetchMyPayouts }  from '../../redux/slices/claimSlice';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { PAYOUT_STATUS_LABELS } from '../../utils/constants';
import useAuth from '../../hooks/useAuth';

export default function Dashboard() {
  const dispatch  = useDispatch();
  const { user, logout } = useAuth();
  const { policies } = useSelector((s) => s.policy);
  const { claims }   = useSelector((s) => s.claim);

  useEffect(() => {
    dispatch(fetchMyPolicies());
    dispatch(fetchMyPayouts());
  }, [dispatch]);

  const activePolicy = policies.find((p) => p.status === 'ACTIVE');
  const recentClaims = claims.slice(0, 3);

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">🛡️ GigShield</h1>
          <p className="text-slate-400 text-sm">Welcome, {user?.name} 👋</p>
        </div>
        <button onClick={logout} className="text-slate-400 hover:text-red-400 text-sm transition">Logout</button>
      </div>

      {/* Active Policy Card */}
      <div className="card mb-6">
        <h2 className="text-slate-400 text-sm font-medium mb-3">Active Policy</h2>
        {activePolicy ? (
          <div className="flex justify-between items-center">
            <div>
              <p className="text-xl font-bold text-white">{activePolicy.tier}</p>
              <p className="text-slate-400 text-sm">Expires: {formatDate(activePolicy.endDate)}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-orange-400">{formatCurrency(activePolicy.incomeCap)}</p>
              <p className="text-slate-400 text-xs">income cap</p>
            </div>
          </div>
        ) : (
          <div className="text-center py-4">
            <p className="text-slate-400 mb-3">No active policy</p>
            <Link to="/policy" className="btn-primary text-sm">Buy Coverage →</Link>
          </div>
        )}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <Link to="/policy" className="card hover:border-orange-500 transition cursor-pointer text-center">
          <p className="text-2xl mb-1">📋</p>
          <p className="text-sm font-medium text-white">My Policy</p>
        </Link>
        <Link to="/payouts" className="card hover:border-orange-500 transition cursor-pointer text-center">
          <p className="text-2xl mb-1">💰</p>
          <p className="text-sm font-medium text-white">Payouts</p>
        </Link>
      </div>

      {/* Recent Payouts */}
      <div className="card">
        <h2 className="text-slate-400 text-sm font-medium mb-4">Recent Payouts</h2>
        {recentClaims.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-4">No payouts yet</p>
        ) : (
          recentClaims.map((c) => {
            const statusInfo = PAYOUT_STATUS_LABELS[c.status] || {};
            return (
              <div key={c._id} className="flex justify-between items-center py-3 border-b border-slate-700 last:border-0">
                <div>
                  <p className="text-white text-sm font-medium">{c.trigger?.type?.replace(/_/g, ' ')}</p>
                  <p className="text-slate-400 text-xs">{formatDate(c.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">{formatCurrency(c.amountDue)}</p>
                  <span className={statusInfo.style}>{statusInfo.label}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
