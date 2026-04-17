import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../api/axiosInstance';
import { setCurrentPolicy } from '../redux/policySlice';
import { setClaims } from '../redux/claimSlice';
import toast from 'react-hot-toast';

const DashboardPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { currentPolicy } = useSelector((state) => state.policy);
  const { claims } = useSelector((state) => state.claim);
  
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ totalPayouts: 0, claimsThisMonth: 0 });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [policyRes, claimsRes] = await Promise.all([
          api.get('/policies/active').catch(() => ({ data: { policy: null } })),
          api.get('/claims/my-claims')
        ]);
        
        dispatch(setCurrentPolicy(policyRes.data.policy));
        const fetchedClaims = claimsRes.data.claims || [];
        dispatch(setClaims(fetchedClaims));

        // Calc stats
        const paidClaims = fetchedClaims.filter(c => c.status === 'paid');
        const total = paidClaims.reduce((sum, c) => sum + c.payoutAmount, 0);
        
        const thisMonth = fetchedClaims.filter(c => {
          const d = new Date(c.createdAt);
          const now = new Date();
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }).length;

        setStats({ totalPayouts: total, claimsThisMonth: thisMonth });
      } catch (err) {
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [dispatch]);

  const handleRenew = async () => {
    try {
      toast.loading('Renewing coverage...', { id: 'renew' });
      // Assuming auto-renew creates it, or hitting an endpoint
      await api.post('/policies/create', { tier: currentPolicy?.tier || 'standard' });
      toast.success('Coverage Renewed!', { id: 'renew' });
      window.location.reload();
    } catch (err) {
      toast.error('Failed to renew policy', { id: 'renew' });
    }
  };

  if (loading) return <LoadingSpinner fullScreen />;

  const isExpired = currentPolicy ? new Date(currentPolicy.weekEnd) < new Date() : true;
  const recentClaims = claims.slice(0, 3);

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 animate-fadeIn">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-primary">
            Namaste, {user?.name.split(' ')[0]} 👋
          </h1>
          <StatusBadge status={isExpired ? 'expired' : 'active'} />
        </div>

        {/* Coverage Card */}
        <div className={`rounded-2xl shadow-lg border-t-4 p-6 mb-8 text-white relative overflow-hidden ${isExpired ? 'bg-danger border-red-700' : 'bg-primary border-accent'}`}>
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="text-8xl">🛡️</span>
          </div>
          
          <div className="relative z-10">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-primary-100 font-bold text-sm uppercase tracking-wider mb-1">Current Coverage</p>
                <h2 className="text-3xl font-extrabold capitalize">{currentPolicy?.tier || 'No Active Plan'}</h2>
              </div>
              {!isExpired && currentPolicy && (
                <div className="text-right">
                  <p className="text-sm font-medium text-primary-100 mb-1">Weekly Premium</p>
                  <p className="text-xl font-bold">₹{currentPolicy.premium}</p>
                </div>
              )}
            </div>

            {currentPolicy ? (
              <>
                <div className="grid grid-cols-2 gap-4 mb-6 bg-white/10 rounded-xl p-4 backdrop-blur-sm mt-4">
                  <div>
                    <p className="text-xs font-bold text-primary-100 uppercase mb-1">Period</p>
                    <p className="font-medium text-sm">
                      {new Date(currentPolicy.weekStart).toLocaleDateString()} - {new Date(currentPolicy.weekEnd).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-primary-100 uppercase mb-1">Benefit Cap</p>
                    <p className="font-medium text-sm">₹{currentPolicy.benefitCap}</p>
                  </div>
                </div>
                
                {isExpired && (
                  <button onClick={handleRenew} className="w-full bg-white text-danger font-bold py-3 px-4 rounded-xl hover:bg-gray-50 transition shadow-md">
                    Renew Coverage Now
                  </button>
                )}
                {!isExpired && (
                  <Link to={`/policies/${currentPolicy._id}`} className="inline-block border text-center border-white/30 hover:bg-white/10 text-white font-bold py-2 px-4 rounded-lg transition w-full sm:w-auto">
                    View Policy Details
                  </Link>
                )}
              </>
            ) : (
              <button onClick={handleRenew} className="mt-4 bg-accent text-white font-bold py-3 px-6 rounded-xl shadow-md cursor-pointer inline-block hover:opacity-90">
                Setup Protection Plan
              </button>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 text-center">
            <p className="text-sm font-bold text-gray-500 mb-1">Total Payouts</p>
            <p className="text-2xl font-extrabold text-success">₹{stats.totalPayouts}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 text-center">
            <p className="text-sm font-bold text-gray-500 mb-1">Claims This Month</p>
            <p className="text-2xl font-extrabold text-primary">{stats.claimsThisMonth}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 text-center col-span-2 sm:col-span-1">
            <p className="text-sm font-bold text-gray-500 mb-1">Active Since</p>
            <p className="text-2xl font-extrabold text-accent">{user?.tenure || 0} Weeks</p>
          </div>
        </div>

        {/* Recent Claims */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-primary">Recent Claims</h3>
            <Link to="/payouts" className="text-accent font-bold text-sm hover:underline">View All</Link>
          </div>
          
          {recentClaims.length === 0 ? (
            <p className="text-gray-500 text-center py-6 font-medium">No claims history yet. You're fully protected!</p>
          ) : (
            <div className="space-y-4">
              {recentClaims.map((claim) => (
                <div key={claim._id} className="flex justify-between items-center p-4 border border-gray-50 rounded-xl hover:bg-gray-50 transition">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                      {claim.triggerId?.type === 'heavy_rain' ? '🌧️' : '⚠️'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 tracking-tight">₹{claim.payoutAmount}</p>
                      <p className="text-xs text-gray-500 font-medium">{new Date(claim.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <StatusBadge status={claim.status} />
                </div>
              ))}
            </div>
          )}
        </div>

      </main>
    </div>
  );
};

export default DashboardPage;
