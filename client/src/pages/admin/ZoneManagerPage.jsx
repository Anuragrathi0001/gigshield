import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/Navbar';
import SkeletonLoader from '../../components/SkeletonLoader';
import api from '../../api/axiosInstance';
import toast from 'react-hot-toast';

const ZoneManagerPage = () => {
  const [zones, setZones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editZoneId, setEditZoneId] = useState(null);
  const [editForm, setEditForm] = useState({});

  useEffect(() => {
    fetchZones();
  }, []);

  const fetchZones = async () => {
    try {
      // Assuming GET /admin/dashboard returns zones or a specialized GET /admin/zones
      const res = await api.get('/admin/zones');
      setZones(res.data.data);
    } catch (err) {
      toast.error('Failed to load zones');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (zone) => {
    setEditZoneId(zone._id);
    setEditForm({
      rainMmPerHr: zone.triggerThresholds?.rainMmPerHr || 0,
      heatCelsius: zone.triggerThresholds?.heatCelsius || 0,
      aqiSevere: zone.triggerThresholds?.aqiSevere || 0,
    });
  };

  const handleSave = async (id) => {
    try {
      const res = await api.put(`/admin/zones/${id}`, {
        triggerThresholds: editForm
      });
      // Update local state
      setZones(zones.map(z => z._id === id ? res.data.data : z));
      toast.success('Zone thresholds updated');
      setEditZoneId(null);
    } catch (err) {
      toast.error('Failed to update zone');
    }
  };

  const getRiskColor = (score) => {
    if (score < 40) return 'bg-success text-white shadow-success/50';
    if (score <= 70) return 'bg-accent text-white shadow-accent/50';
    return 'bg-danger text-white shadow-danger/50';
  };

  return (
    <div className="min-h-screen bg-bg">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn">
        <div className="flex items-center gap-4 mb-8">
          <Link to="/admin/dashboard" className="w-10 h-10 rounded-full bg-white shadow flex items-center justify-center text-primary font-bold border border-gray-100 hover:bg-gray-50 transition">←</Link>
          <h1 className="text-3xl font-extrabold text-primary">Zone Management</h1>
        </div>

        {loading ? (
          <SkeletonLoader count={4} />
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-widest border-b border-gray-200">
                    <th className="p-5 font-bold">Zone / City</th>
                    <th className="p-5 font-bold">Risk Level</th>
                    <th className="p-5 font-bold text-center">Rain Threshold (mm/hr)</th>
                    <th className="p-5 font-bold text-center">Heat Config (°C)</th>
                    <th className="p-5 font-bold text-center">AQI Critical</th>
                    <th className="p-5 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {zones.map(zone => {
                    const isEditing = editZoneId === zone._id;
                    const thresholds = zone.triggerThresholds || {};
                    return (
                      <tr key={zone._id} className="hover:bg-gray-50/50 transition">
                        <td className="p-5">
                          <p className="font-bold text-primary">{zone.name}</p>
                          <p className="text-xs text-gray-500">{zone.city}</p>
                        </td>
                        <td className="p-5">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold shadow-md ${getRiskColor(zone.riskScore)}`}>
                            {zone.riskScore}
                          </span>
                        </td>
                        <td className="p-5 text-center">
                          {isEditing ? (
                            <input type="number" value={editForm.rainMmPerHr} onChange={e => setEditForm({...editForm, rainMmPerHr: e.target.value})} className="w-20 text-center border-2 border-primary rounded p-1" />
                          ) : (
                            <span className="font-bold text-gray-700">{thresholds.rainMmPerHr}</span>
                          )}
                        </td>
                        <td className="p-5 text-center">
                          {isEditing ? (
                            <input type="number" value={editForm.heatCelsius} onChange={e => setEditForm({...editForm, heatCelsius: e.target.value})} className="w-20 text-center border-2 border-primary rounded p-1" />
                          ) : (
                            <span className="font-bold text-gray-700">{thresholds.heatCelsius}</span>
                          )}
                        </td>
                        <td className="p-5 text-center">
                          {isEditing ? (
                            <input type="number" value={editForm.aqiSevere} onChange={e => setEditForm({...editForm, aqiSevere: e.target.value})} className="w-20 text-center border-2 border-primary rounded p-1" />
                          ) : (
                            <span className="font-bold text-gray-700">{thresholds.aqiSevere}</span>
                          )}
                        </td>
                        <td className="p-5 text-right">
                          {isEditing ? (
                            <button onClick={() => handleSave(zone._id)} className="text-success font-bold hover:underline">Save</button>
                          ) : (
                            <button onClick={() => handleEditClick(zone)} className="text-accent font-bold hover:underline">Edit ✎</button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {zones.length === 0 && (
              <p className="text-center py-8 text-gray-500 font-medium">No zones configured in the system.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default ZoneManagerPage;
