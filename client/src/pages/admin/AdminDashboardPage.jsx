import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import LoadingSpinner from '../../components/LoadingSpinner';
import SkeletonLoader from '../../components/SkeletonLoader';
import api from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [showSimulateModal, setShowSimulateModal] = useState(false);

  // Simulation form
  const [simZone, setSimZone] = useState('');
  const [simType, setSimType] = useState('heavy_rain');
  const [zones, setZones] = useState([]);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashRes, zoneRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/zones')
        ]);
        setData(dashRes.data.dashboard);
        setZones(zoneRes.data.zones);
        if (zoneRes.data.zones && zoneRes.data.zones.length > 0) {
          setSimZone(zoneRes.data.zones[0]._id);
        }
      } catch (err) {
        toast.error('Failed to load admin dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      const res = await api.post('/admin/simulate-disruption', {
        zoneId: simZone,
        type: simType
      });
      toast.success(`Disruption Simulated! Created ${res.data.data.claimsCreated} claims.`);
      setShowSimulateModal(false);
      // Reload page to update stats
      window.location.reload();
    } catch (err) {
      toast.error('Simulation failed');
    } finally {
      setSimulating(false);
    }
  };

  const COLORS = ['#1A3C5E', '#F5A623', '#22C55E', '#EF4444', '#8B5CF6'];

  if (loading) {
    return (
      <div className="min-h-screen bg-bg">
        <Navbar />
        <main className="max-w-7xl mx-auto px-4 py-8">
          <SkeletonLoader count={4} />
        </main>
      </div>
    );
  }

  const {
    totalActivePolicies,
    totalPayoutsThisWeek,
    totalPremiumsThisWeek,
    lossRatio,
    claimsByType,
    fraudQueue,
    activePoliciesByTier,
    activePoliciesByCity
  } = data;

  // Formatting for Recharts
  const barData = claimsByType.map(c => ({ name: c._id.replace('_', ' '), count: c.count }));
  const pieData = activePoliciesByTier.map(c => ({ name: c._id, count: c.count }));

  const rawLossRatio = parseFloat(lossRatio);
  const lossColor = rawLossRatio < 50 ? 'text-success' : rawLossRatio <= 80 ? 'text-accent' : 'text-danger';

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-extrabold text-primary">Admin Overview</h1>
          <button 
            onClick={() => setShowSimulateModal(true)} 
            className="bg-danger text-white font-bold py-2 px-6 rounded-xl hover:bg-red-600 transition shadow-lg animate-pulse"
          >
            🔴 Simulate Disruption
          </button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-gray-500 font-bold text-sm uppercase tracking-wide mb-2">Active Policies</h3>
            <p className="text-4xl font-extrabold text-primary">{totalActivePolicies}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative group">
            <h3 className="text-gray-500 font-bold text-sm uppercase tracking-wide mb-2">Fraud Queue</h3>
            <p className="text-4xl font-extrabold text-danger">{fraudQueue}</p>
            {fraudQueue > 0 && (
              <Link to="/admin/fraud-queue" className="absolute inset-0 bg-danger/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition rounded-2xl font-bold text-danger">Review Now →</Link>
            )}
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-gray-500 font-bold text-sm uppercase tracking-wide mb-2">Loss Ratio</h3>
            <p className={`text-4xl font-extrabold ${lossColor}`}>{lossRatio}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-gray-500 font-bold text-sm uppercase tracking-wide mb-2">Weekly Payouts</h3>
            <p className="text-4xl font-extrabold text-success">₹{totalPayoutsThisWeek}</p>
          </div>
        </div>

        {/* Charts Container */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-primary mb-6">Claims by Disruption Type</h3>
            <div className="h-64">
              {barData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <XAxis dataKey="name" tick={{fontSize: 12}} />
                    <YAxis allowDecimals={false} />
                    <Tooltip cursor={{fill: '#f3f4f6'}} />
                    <Bar dataKey="count" fill="#1A3C5E" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400 font-medium font-mono border-2 border-dashed rounded-xl">No active claims</div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-primary mb-6">Active Policies by Tier</h3>
            <div className="h-64 flex items-center justify-center">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="count">
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 font-medium font-mono border-2 border-dashed rounded-xl">No active policies</div>
              )}
            </div>
          </div>

        </div>

        {/* Predictive Panel & City Stats */}
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-primary mb-4">Policies by City</h3>
            <div className="space-y-4">
              {activePoliciesByCity.length === 0 && <p className="text-gray-500 text-sm">No data available.</p>}
              {activePoliciesByCity.map(c => (
                <div key={c._id} className="flex justify-between items-center border-b pb-2">
                  <span className="font-bold text-gray-700">{c._id}</span>
                  <span className="bg-gray-100 text-primary font-extrabold px-3 py-1 rounded-full text-sm">{c.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-gradient-to-br from-[#1A3C5E] to-[#2c5380] p-6 rounded-2xl shadow-lg border border-primary-100 text-white">
            <h3 className="text-lg font-bold text-accent mb-4 flex items-center gap-2"><span>🔮</span> Predictive Risk Radar (Next 7 Days)</h3>
            <div className="grid sm:grid-cols-2 gap-4">
               {/* Just showing dummy predictive data using existing zones for flavor */}
               {zones.slice(0, 4).map((z, idx) => (
                 <div key={z._id} className="bg-white/10 p-4 rounded-xl border border-white/20 backdrop-blur-sm">
                   <div className="flex justify-between items-start mb-2">
                     <p className="font-bold text-white">{z.name}</p>
                     <span className={`text-xs font-bold px-2 py-0.5 rounded ${idx % 2 === 0 ? 'bg-red-500/20 text-red-100' : 'bg-yellow-500/20 text-yellow-100'}`}>
                       {idx % 2 === 0 ? 'High Risk' : 'Medium Risk'}
                     </span>
                   </div>
                   <p className="text-sm text-primary-100">Primary Threat: {idx % 2 === 0 ? 'Heavy Rain' : 'Extreme Heat'}</p>
                   <div className="w-full bg-black/20 h-2 rounded-full mt-3">
                     <div className={`h-2 rounded-full ${idx % 2 === 0 ? 'bg-red-400' : 'bg-yellow-400'}`} style={{width: idx % 2 === 0 ? '85%' : '60%'}}></div>
                   </div>
                 </div>
               ))}
            </div>
          </div>
        </div>
      </main>

      {/* Simulation Modal */}
      {showSimulateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-extrabold text-danger mb-2">Trigger Disruption</h2>
            <p className="text-gray-500 text-sm mb-6">Simulate a disruption to automatically generate claims and test the fraud engine.</p>
            
            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Disruption Zone</label>
                <select value={simZone} onChange={(e) => setSimZone(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-danger bg-white">
                  {zones.map(z => <option key={z._id} value={z._id}>{z.name} - {z.city}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Trigger Type</label>
                <select value={simType} onChange={(e) => setSimType(e.target.value)} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-danger bg-white">
                  <option value="heavy_rain">Heavy Rain</option>
                  <option value="extreme_heat">Extreme Heat</option>
                  <option value="severe_aqi">Severe AQI</option>
                  <option value="curfew">Curfew</option>
                  <option value="platform_outage">Platform Outage</option>
                </select>
              </div>
            </div>

            <div className="flex gap-4">
              <button disabled={simulating} onClick={() => setShowSimulateModal(false)} className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition">
                Cancel
              </button>
              <button disabled={simulating} onClick={handleSimulate} className="flex-1 py-3 px-4 bg-danger text-white font-bold rounded-xl hover:bg-red-600 transition disabled:opacity-50">
                {simulating ? 'Running...' : '🔥 Execute'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboardPage;
