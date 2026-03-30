import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import SkeletonLoader from '../../components/SkeletonLoader';
import api from '../../api/axiosInstance';
import toast from 'react-hot-toast';

const FraudQueuePage = () => {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchQueue();
  }, []);

  const fetchQueue = async () => {
    try {
      const res = await api.get('/admin/claims/fraud-queue');
      setQueue(res.data.claims);
    } catch (err) {
      toast.error('Failed to load fraud queue');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id, decision) => {
    if (decision === 'reject' && !reviewNote.trim()) {
      toast.error('Must provide a review note when rejecting');
      return;
    }
    
    if (!window.confirm(`Are you sure you want to ${decision.toUpperCase()} this claim?`)) return;

    setProcessing(true);
    try {
      await api.put(`/admin/claims/${id}/review`, { decision, reviewNote });
      toast.success(`Claim ${decision}ed successfully!`);
      // Remove from UI
      setQueue(prev => prev.filter(c => c._id !== id));
      setExpandedId(null);
      setReviewNote('');
    } catch (err) {
      toast.error('Failed to process review');
    } finally {
      setProcessing(false);
    }
  };

  const truncate = (str, len=10) => str.length > len ? str.slice(0,len)+'...' : str;

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
        <div className="flex items-center gap-4 mb-8">
          <Link to="/admin/dashboard" className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center text-primary font-bold border border-gray-100 hover:bg-gray-50 transition">←</Link>
          <h1 className="text-3xl font-extrabold text-primary">Fraud Review Queue</h1>
          <span className="ml-auto bg-danger/10 text-danger font-bold px-4 py-1.5 rounded-full">{queue.length} Pending</span>
        </div>

        {loading ? (
          <SkeletonLoader count={5} />
        ) : queue.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl shadow-sm text-center border border-gray-100">
            <p className="text-6xl mb-4">🎉</p>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Queue is Empty!</h3>
            <p className="text-gray-500">All flagged claims have been reviewed successfully.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Table Header */}
            <div className="grid grid-cols-12 gap-4 p-5 bg-gray-50 border-b border-gray-200 text-xs font-bold text-gray-500 uppercase tracking-wider">
              <div className="col-span-3">Worker Info</div>
              <div className="col-span-2">Disruption</div>
              <div className="col-span-2">Payout</div>
              <div className="col-span-4">Fraud Score</div>
              <div className="col-span-1 text-right">Actions</div>
            </div>

            {/* Table Rows */}
            <div className="divide-y divide-gray-100">
              {queue.map(claim => (
                <div key={claim._id} className="transition-colors hover:bg-gray-50/50">
                  <div 
                    className="grid grid-cols-12 gap-4 p-5 items-center cursor-pointer"
                    onClick={() => setExpandedId(expandedId === claim._id ? null : claim._id)}
                  >
                    <div className="col-span-3">
                      <p className="font-bold text-primary">{claim.userId?.name || 'Unknown'}</p>
                      <p className="text-xs text-gray-500">{claim.userId?.phone} • {claim.userId?.city}</p>
                    </div>
                    <div className="col-span-2">
                       <p className="font-medium text-gray-800 capitalize truncate">{claim.triggerId?.type.replace('_', ' ')}</p>
                       <p className="text-xs text-gray-400">{new Date(claim.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="col-span-2">
                       <p className="font-extrabold text-accent">₹{claim.payoutAmount}</p>
                    </div>
                    <div className="col-span-4 flex items-center gap-3">
                       <span className={`font-extrabold ${claim.fraudScore > 70 ? 'text-danger' : 'text-accent'}`}>{claim.fraudScore || 0}</span>
                       <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                         <div className={`h-full rounded-full ${claim.fraudScore > 70 ? 'bg-danger' : 'bg-accent'}`} style={{ width: `${Math.min(claim.fraudScore || 0, 100)}%` }}></div>
                       </div>
                    </div>
                    <div className="col-span-1 text-right text-gray-400 font-bold">
                       ▼
                    </div>
                  </div>

                  {/* Expanded Detail */}
                  {expandedId === claim._id && (
                    <div className="px-5 pb-6 pt-2 bg-gray-50/80 border-t border-gray-100">
                      <div className="grid lg:grid-cols-2 gap-8">
                        <div>
                          <h4 className="font-bold text-sm text-gray-600 mb-4 uppercase tracking-wider">Signals Breakdown</h4>
                          <div className="space-y-3">
                            {/* Dummy breakdown as the API only returns a flat fraudScore right now, but showing UI intention */}
                            <div className="flex justify-between text-sm"><span>GPS Discrepancy</span> <span className="font-bold text-danger">+{(claim.fraudScore * 0.4).toFixed(0)}</span></div>
                            <div className="flex justify-between text-sm"><span>Behavioral Flags</span> <span className="font-bold text-accent">+{(claim.fraudScore * 0.3).toFixed(0)}</span></div>
                            <div className="flex justify-between text-sm"><span>Device Spoofing</span> <span className="font-bold text-success">+{(claim.fraudScore * 0.1).toFixed(0)}</span></div>
                            <div className="flex justify-between text-sm"><span>Network Match</span> <span className="font-bold text-accent">+{(claim.fraudScore * 0.2).toFixed(0)}</span></div>
                          </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-gray-200">
                          <h4 className="font-bold text-sm text-gray-600 mb-2 uppercase tracking-wider">Review Action</h4>
                          <textarea 
                            className="w-full text-sm p-3 border rounded-xl mb-4 focus:outline-none focus:border-primary"
                            placeholder="Add internal review notes here (mandatory for rejection)..."
                            rows="2"
                            value={reviewNote}
                            onChange={(e) => setReviewNote(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                          ></textarea>
                          <div className="flex gap-2">
                             <button disabled={processing} onClick={(e) => { e.stopPropagation(); handleReview(claim._id, 'approve'); }} className="flex-1 bg-success text-white py-2 rounded-xl font-bold hover:bg-green-600 transition shadow-sm">✅ Approve Payout</button>
                             <button disabled={processing} onClick={(e) => { e.stopPropagation(); handleReview(claim._id, 'reject'); }} className="flex-1 bg-white text-danger border-2 border-danger py-2 rounded-xl font-bold hover:bg-red-50 transition shadow-sm">❌ Reject Claim</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default FraudQueuePage;
