import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setToken, setUser } from '../redux/authSlice';
import api from '../api/axiosInstance';
import toast from 'react-hot-toast';
import TierCard from '../components/TierCard';

const OnboardingPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [zones, setZones] = useState([]);
  const [fetchingZones, setFetchingZones] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    city: 'Delhi',
    zoneId: '',
    platform: 'zomato',
    platformWorkerId: '',
    avgWeeklyIncome: 4000,
    upiId: '',
    tier: 'standard'
  });

  const cities = ['Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Pune'];

  useEffect(() => {
    const fetchZones = async () => {
      setFetchingZones(true);
      try {
        const tempToken = localStorage.getItem('tempToken');
        // temporarily attach tempToken if api intercepts global token
        // since axoisInstance uses token, let's pass it in headers for this specific call or set it globally
        const res = await api.get('/admin/zones', {
          headers: { Authorization: `Bearer ${tempToken}` }
        });
        const cityZones = res.data.data.filter(z => z.city === formData.city && z.isActive);
        setZones(cityZones);
        if (cityZones.length > 0) {
          setFormData(prev => ({ ...prev, zoneId: cityZones[0]._id }));
        } else {
          setFormData(prev => ({ ...prev, zoneId: '' }));
        }
      } catch (err) {
        console.error('Failed to load zones', err);
      } finally {
        setFetchingZones(false);
      }
    };
    fetchZones();
  }, [formData.city]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNext = () => setStep(prev => prev + 1);
  const handleBack = () => setStep(prev => prev - 1);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const tempToken = localStorage.getItem('tempToken');
      const tempPhone = localStorage.getItem('tempPhone');

      // 1. Register Worker
      const regRes = await api.post('/workers/register', 
        { ...formData, phone: tempPhone },
        { headers: { Authorization: `Bearer ${tempToken}` } }
      );

      const realToken = regRes.data.token;
      const user = regRes.data.worker;

      // 2. Clear temp, set real auth
      localStorage.removeItem('tempToken');
      localStorage.removeItem('tempPhone');
      dispatch(setToken(realToken));
      dispatch(setUser(user));

      // 3. Create initial policy
      await api.post('/policies/create', { tier: formData.tier }, {
        headers: { Authorization: `Bearer ${realToken}` }
      });

      toast.success('Registration successful! Welcome to GigShield.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg flex flex-col pt-10 px-4">
      <div className="max-w-2xl w-full mx-auto bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
        
        {/* Header Progress */}
        <div className="bg-primary px-8 py-6 text-white text-center">
          <h2 className="text-2xl font-extrabold mb-4">Complete Your Profile</h2>
          <div className="flex items-center justify-between relative">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-primary-100/30 rounded-full"></div>
            <div className={`absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-accent rounded-full transition-all duration-300`} style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
            
            {[1, 2, 3, 4].map(num => (
              <div key={num} className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${step >= num ? 'bg-accent text-white' : 'bg-primary-100/50 text-white/50'}`}>
                {num}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs mt-2 font-medium opacity-80">
            <span>Personal</span>
            <span className="ml-[10%]">Work</span>
            <span className="mr-[10%]">Payment</span>
            <span>Plan</span>
          </div>
        </div>

        <div className="p-8">
          {step === 1 && (
            <div className="space-y-5 animate-fadeIn">
              <h3 className="text-xl font-bold text-primary mb-6">Personal Details</h3>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Full Name</label>
                <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent" placeholder="e.g. Rahul Sharma" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">City</label>
                  <select name="city" value={formData.city} onChange={handleChange} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent bg-white">
                    {cities.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Delivery Zone {fetchingZones && <span className="animate-spin text-xs inline-block ml-2">⏳</span>}</label>
                  <select name="zoneId" value={formData.zoneId} onChange={handleChange} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent bg-white" disabled={fetchingZones || zones.length === 0}>
                    {zones.length === 0 ? <option value="">No zones found</option> : zones.map(z => <option key={z._id} value={z._id}>{z.name}</option>)}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5 animate-fadeIn">
              <h3 className="text-xl font-bold text-primary mb-6">Work Profile</h3>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Delivery Platform</label>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setFormData(p=>({...p, platform: 'zomato'}))} className={`py-3 rounded-xl border-2 font-bold transition ${formData.platform === 'zomato' ? 'border-accent bg-accent/10 text-accent' : 'border-gray-200 text-gray-500'}`}>Zomato</button>
                  <button onClick={() => setFormData(p=>({...p, platform: 'swiggy'}))} className={`py-3 rounded-xl border-2 font-bold transition ${formData.platform === 'swiggy' ? 'border-accent bg-accent/10 text-accent' : 'border-gray-200 text-gray-500'}`}>Swiggy</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Platform ID (Optional)</label>
                <input type="text" name="platformWorkerId" value={formData.platformWorkerId} onChange={handleChange} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent" placeholder="e.g. Z-123456" />
              </div>
              <div>
                <label className="flex justify-between text-sm font-bold text-gray-700 mb-2">
                  <span>Avg. Weekly Income</span>
                  <span className="text-accent">₹{formData.avgWeeklyIncome}</span>
                </label>
                <input type="range" name="avgWeeklyIncome" min="1000" max="10000" step="500" value={formData.avgWeeklyIncome} onChange={handleChange} className="w-full accent-accent" />
                <div className="flex justify-between text-xs text-gray-400 mt-1 font-medium">
                  <span>₹1k</span><span>₹10k</span>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5 animate-fadeIn">
              <h3 className="text-xl font-bold text-primary mb-2">Payment Setup</h3>
              <p className="text-sm text-gray-600 mb-6 font-medium bg-blue-50 p-4 border border-blue-100 rounded-xl">
                GigShield auto-disburses payouts directly to your UPI ID when extreme weather disrupts your zone. <b>Set it up securely now.</b>
              </p>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Your UPI ID</label>
                <input type="text" name="upiId" value={formData.upiId} onChange={handleChange} className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent" placeholder="username@bank" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5 animate-fadeIn">
              <h3 className="text-xl font-bold text-primary mb-6">Choose Your Protection</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <TierCard 
                  tier={{ id: 'basic', premium: 29, benefitCap: 500 }}
                  selected={formData.tier === 'basic'}
                  onSelect={() => setFormData(p=>({...p, tier: 'basic'}))}
                  features={[{text: 'Rain & Heat', active: true}, {text: 'AQI Tracking', active: false}, {text: 'Platform Outages', active: false}]}
                />
                <TierCard 
                  tier={{ id: 'standard', premium: 49, benefitCap: 1000 }}
                  selected={formData.tier === 'standard'}
                  onSelect={() => setFormData(p=>({...p, tier: 'standard'}))}
                  features={[{text: 'Rain & Heat', active: true}, {text: 'Severe AQI', active: true}, {text: 'Platform Outages', active: false}]}
                />
                <TierCard 
                  tier={{ id: 'premium', premium: 79, benefitCap: 1800 }}
                  selected={formData.tier === 'premium'}
                  onSelect={() => setFormData(p=>({...p, tier: 'premium'}))}
                  features={[{text: 'All Weather Alerts', active: true}, {text: 'Severe AQI', active: true}, {text: 'Platform Outages', active: true}]}
                />
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-4 mt-8 pt-6 border-t border-gray-100">
            {step > 1 && (
              <button disabled={loading} onClick={handleBack} className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition">
                Back
              </button>
            )}
            {step < 4 ? (
              <button disabled={step===1 && (!formData.name || !formData.zoneId)} onClick={handleNext} className="flex-1 py-3 px-4 bg-primary text-white font-bold rounded-xl hover:bg-opacity-90 transition">
                Next Step
              </button>
            ) : (
              <button disabled={loading} onClick={handleSubmit} className="flex-[2] py-3 px-4 bg-accent text-white font-bold rounded-xl hover:bg-opacity-90 transition disabled:opacity-50">
                {loading ? 'Activating...' : 'Activate Coverage ✨'}
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default OnboardingPage;
