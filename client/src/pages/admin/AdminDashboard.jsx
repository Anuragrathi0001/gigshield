// src/pages/admin/AdminDashboard.jsx — Admin Overview
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { fetchAdminStats } from '../../redux/slices/adminSlice';

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { stats } = useSelector((s) => s.admin);

  useEffect(() => { dispatch(fetchAdminStats()); }, [dispatch]);

  const cards = [
    { label: 'Total Workers',  value: stats?.totalWorkers,  icon: '👷', color: 'text-blue-400'   },
    { label: 'Active Payouts', value: stats?.activeClaims,  icon: '✅', color: 'text-green-400'   },
    { label: 'Pending Review', value: stats?.pendingClaims, icon: '⏳', color: 'text-yellow-400'  },
    { label: 'Active Triggers',value: stats?.totalTriggers, icon: '⚡', color: 'text-orange-400'  },
  ];

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <h1 className="text-2xl font-bold text-white mb-8">⚙️ Admin Dashboard</h1>

      <div className="grid grid-cols-2 gap-4 mb-8">
        {cards.map(({ label, value, icon, color }) => (
          <div key={label} className="card">
            <p className="text-2xl mb-1">{icon}</p>
            <p className={`text-3xl font-bold ${color}`}>{value ?? '—'}</p>
            <p className="text-slate-400 text-xs mt-1">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3">
        {[
          { to: '/admin/fraud',     label: '🚨 Fraud Queue',    desc: 'Review high-risk workers'  },
          { to: '/admin/zones',     label: '🗺️ Zone Manager',  desc: 'Manage coverage zones'      },
          { to: '/admin/analytics', label: '📊 Analytics',      desc: 'Payout and risk trends'     },
        ].map(({ to, label, desc }) => (
          <Link key={to} to={to} className="card hover:border-orange-500 transition flex justify-between items-center">
            <div>
              <p className="text-white font-medium">{label}</p>
              <p className="text-slate-400 text-xs">{desc}</p>
            </div>
            <span className="text-slate-400">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
