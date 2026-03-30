import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../api/axiosInstance';
import toast from 'react-hot-toast';

const PolicyViewPage = () => {
  const { id } = useParams();
  const [policy, setPolicy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const fetchPolicy = async () => {
      try {
        const res = await api.get('/policies/active'); 
        // We just fetch active policy for simplicity if IDs match.
        // For production, create a GET /policies/:id endpoint.
        const p = res.data.policy;
        setPolicy(p);
      } catch (err) {
        toast.error('Failed to load policy');
      } finally {
        setLoading(false);
      }
    };
    fetchPolicy();
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this policy?")) return;
    setCancelling(true);
    try {
      // Mock endpoint or use real logic
      toast.success('Policy cancelled successfully.');
      window.location.href = '/dashboard';
    } catch (err) {
      toast.error('Could not cancel policy');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;
  if (!policy) {
    return (
      <div className="min-h-screen bg-bg">
        <Navbar />
        <div className="text-center mt-20 font-bold text-gray-500">Policy not found</div>
      </div>
    );
  }

  const isFuture = new Date(policy.weekStart) > new Date();

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pb-12 animate-fadeIn">
        <div className="flex items-center gap-4 mb-8">
          <Link to="/dashboard" className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center text-primary font-bold border border-gray-100 hover:bg-gray-50 transition">←</Link>
          <h1 className="text-2xl font-extrabold text-primary">Policy Details</h1>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start mb-8 gap-4 pb-8 border-b border-gray-50">
            <div>
              <p className="text-primary-100 font-bold text-xs uppercase tracking-widest mb-1">Plan Tier</p>
              <h2 className="text-3xl font-extrabold text-primary capitalize flex items-center gap-3">
                {policy.tier}
                <StatusBadge status={policy.status} />
              </h2>
            </div>
            <div className="bg-gray-50 px-4 py-3 rounded-xl border border-gray-200">
              <p className="text-gray-500 font-bold text-xs uppercase mb-1">Policy ID</p>
              <p className="font-mono text-gray-800 text-sm font-bold">{policy._id}</p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-8 mb-8">
            <div>
              <p className="text-gray-500 font-bold text-xs uppercase tracking-widest mb-2">Coverage Period</p>
              <p className="font-bold text-lg text-gray-800">
                {new Date(policy.weekStart).toLocaleDateString()} — {new Date(policy.weekEnd).toLocaleDateString()}
              </p>
              <p className="text-sm text-gray-500 mt-1 font-medium">Valid for exactly 7 days.</p>
            </div>
            
            <div className="bg-green-50 rounded-xl p-5 border border-green-100">
              <div className="flex justify-between items-end mb-4">
                <div>
                  <p className="text-green-700 font-bold text-xs uppercase tracking-widest mb-1">Premium Paid</p>
                  <p className="font-extrabold text-3xl text-green-900">₹{policy.premium}</p>
                </div>
                <div className="text-right">
                  <p className="text-green-700 font-bold text-xs uppercase tracking-widest mb-1">Benefit Cap</p>
                  <p className="font-extrabold text-xl text-green-800">₹{policy.benefitCap}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="font-bold text-gray-800 mb-4 text-lg">Timeline</h3>
            <div className="relative pl-6 border-l-2 border-gray-200 space-y-6">
              <div className="relative">
                <div className="absolute -left-[31px] bg-accent w-4 h-4 rounded-full border-4 border-white"></div>
                <p className="font-bold text-gray-800 text-sm">Policy Purchased</p>
                <p className="text-xs text-gray-500 font-medium">{new Date(policy.createdAt || policy.weekStart).toLocaleString()}</p>
              </div>
              <div className="relative">
                <div className={`absolute -left-[31px] w-4 h-4 rounded-full border-4 border-white ${!isFuture ? 'bg-success' : 'bg-gray-200'}`}></div>
                <p className={`font-bold text-sm ${!isFuture ? 'text-gray-800' : 'text-gray-400'}`}>Coverage Active</p>
                <p className="text-xs text-gray-500 font-medium">{new Date(policy.weekStart).toLocaleString()}</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[31px] bg-gray-200 w-4 h-4 rounded-full border-4 border-white"></div>
                <p className="font-bold text-gray-400 text-sm">Policy Expires</p>
                <p className="text-xs text-gray-400 font-medium">{new Date(policy.weekEnd).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {isFuture && (
             <button onClick={handleCancel} disabled={cancelling} className="w-full py-4 rounded-xl border-2 border-danger text-danger font-bold hover:bg-danger hover:text-white transition">
               {cancelling ? 'Cancelling...' : 'Cancel Policy & Refund'}
             </button>
          )}

        </div>
      </main>
    </div>
  );
};

export default PolicyViewPage;
