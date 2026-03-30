import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../api/axiosInstance';
import { setClaims } from '../redux/claimSlice';

const PayoutHistoryPage = () => {
  const dispatch = useDispatch();
  const { claims } = useSelector((state) => state.claim);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const fetchClaims = async () => {
      try {
        const res = await api.get('/claims/my-claims');
        dispatch(setClaims(res.data.data));
      } catch (err) {
        console.error('Failed to grab claims');
      } finally {
        setLoading(false);
      }
    };
    if (claims.length === 0) {
      fetchClaims();
    } else {
      setLoading(false);
    }
  }, [dispatch, claims.length]);

  const filteredClaims = filter === 'All' 
    ? claims 
    : claims.filter(c => c.status.toLowerCase().replace('_', ' ') === filter.toLowerCase());

  const getIcon = (type) => {
    switch(type) {
      case 'heavy_rain': return '🌧️';
      case 'extreme_heat': return '☀️';
      case 'severe_aqi': return '😷';
      default: return '⚠️';
    }
  };

  const getFraudRiskLabel = (score) => {
    if (score <= 30) return <span className="text-success font-bold">Low Risk</span>;
    if (score <= 66) return <span className="text-accent font-bold">Medium Risk</span>;
    return <span className="text-danger font-bold">High Risk</span>;
  };

  if (loading) return <LoadingSpinner fullScreen />;

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pb-12 animate-fadeIn">
        <div className="flex items-center gap-4 mb-6">
          <Link to="/dashboard" className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center text-primary font-bold border border-gray-100 hover:bg-gray-50 transition">←</Link>
          <h1 className="text-2xl font-extrabold text-primary">Payout History</h1>
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 hide-scrollbar">
          {['All', 'Paid', 'Approved', 'Under Review', 'Rejected'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition ${
                filter === f ? 'bg-primary text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200 hover:border-primary/50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {filteredClaims.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl shadow-sm text-center border border-gray-100">
              <p className="text-5xl mb-4">📜</p>
              <h3 className="text-lg font-bold text-gray-800 mb-1">No Claims Found</h3>
              <p className="text-sm text-gray-500">You don't have any claims matching this filter.</p>
            </div>
          ) : (
            filteredClaims.map((claim) => (
              <div key={claim._id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden transition-all">
                {/* Header Row */}
                <div 
                  className="p-5 flex items-center justify-between cursor-pointer hover:bg-gray-50"
                  onClick={() => setExpandedId(expandedId === claim._id ? null : claim._id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-bg flex items-center justify-center text-2xl shadow-inner">
                      {getIcon(claim.triggerId?.type)}
                    </div>
                    <div>
                      <p className="font-extrabold text-lg text-gray-900 border-b-2 border-transparent hover:border-accent inline-block pb-0.5">₹{claim.payoutAmount}</p>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest">{new Date(claim.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={claim.status} />
                    <span className={`text-gray-400 font-bold transition-transform ${expandedId === claim._id ? 'rotate-180' : ''}`}>▼</span>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedId === claim._id && (
                  <div className="px-5 pb-5 pt-2 border-t border-gray-50 bg-gray-50/50">
                    <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                      <div>
                        <p className="text-gray-500 font-bold text-xs uppercase mb-1">Disruption Type</p>
                        <p className="font-semibold text-gray-800 capitalize">{(claim.triggerId?.type || 'Unknown').replace('_', ' ')}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-bold text-xs uppercase mb-1">Fraud Score Check</p>
                        <p>{getFraudRiskLabel(claim.fraudScore || 0)} <span className="text-gray-400">({claim.fraudScore || 0}/100)</span></p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-bold text-xs uppercase mb-1">Hours Lost</p>
                        <p className="font-semibold text-gray-800">{claim.hoursLost || 0} Hours</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-bold text-xs uppercase mb-1">Payout Ref</p>
                        <p className="font-mono text-gray-800 text-xs mt-1 bg-white px-2 py-1 rounded inline-block border">{claim.payoutRef || 'Pending'}</p>
                      </div>
                    </div>
                    
                    {claim.status === 'rejected' && (
                      <div className="mt-4 bg-red-50 p-4 rounded-xl border border-red-100">
                        <p className="text-red-800 font-bold text-sm mb-2">Claim Application Rejected</p>
                        <p className="text-xs text-red-600">{claim.reviewNote || 'No specific reason provided by administrator.'}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </main>
    </div>
  );
};

export default PayoutHistoryPage;
