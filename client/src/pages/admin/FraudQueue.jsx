// src/pages/admin/FraudQueue.jsx — Admin Fraud Queue
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchFraudQueue } from '../../redux/slices/adminSlice';
import useFraudScore from '../../hooks/useFraudScore';

const FraudWorkerRow = ({ worker }) => {
  const { label, color } = useFraudScore(worker.fraudScore);
  return (
    <div className="card mb-3 flex justify-between items-center">
      <div>
        <p className="font-medium text-white">{worker.name}</p>
        <p className="text-slate-400 text-xs">{worker.email} · {worker.platform}</p>
      </div>
      <div className="text-right">
        <p className="text-white font-semibold">{(worker.fraudScore * 100).toFixed(0)}%</p>
        <span className={color}>{label}</span>
      </div>
    </div>
  );
};

export default function FraudQueue() {
  const dispatch = useDispatch();
  const { fraudQueue } = useSelector((s) => s.admin);

  useEffect(() => { dispatch(fetchFraudQueue()); }, [dispatch]);

  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <h1 className="text-2xl font-bold text-white mb-2">🚨 Fraud Queue</h1>
      <p className="text-slate-400 text-sm mb-6">Workers with HIGH fraud scores (>66%). Payouts are blocked for these workers.</p>
      {fraudQueue.length === 0
        ? <div className="card text-center py-8"><p className="text-slate-400">No high-risk workers 🎉</p></div>
        : fraudQueue.map((w) => <FraudWorkerRow key={w._id} worker={w} />)
      }
    </div>
  );
}
