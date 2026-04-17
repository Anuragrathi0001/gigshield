import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setToken, setUser } from '../redux/authSlice';
import api from '../api/axiosInstance';
import toast from 'react-hot-toast';
import TierCard from '../components/TierCard';
import { MdDeliveryDining, MdOutlineTakeoutDining } from 'react-icons/md';
import { FaShoppingBasket, FaBolt, FaIdCard, FaWallet, FaLock, FaMobileAlt } from 'react-icons/fa';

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

  const [allCities, setAllCities] = useState([]);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  
  const suggestedCities = ['Delhi', 'Mumbai', 'Bengaluru', 'Chennai', 'Pune', 'Hyderabad', 'Kolkata', 'Ahmedabad'];

  useEffect(() => {
    const fetchAllCities = async () => {
      try {
        const res = await fetch('https://countriesnow.space/api/v0.1/countries/cities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ country: 'India' })
        });
        const data = await res.json();
        if (!data.error) {
          setAllCities(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch cities', err);
        setAllCities(suggestedCities); // Fallback to suggested
      }
    };
    fetchAllCities();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.city-selector-container')) {
        setShowCityDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const fetchZones = async () => {
      setFetchingZones(true);
      try {
        const res = await api.get('/zone');
        const cityZones = res.data.zones.filter(z => z.city === formData.city && z.isActive);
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

      // 3. Create initial policy (Commented out until backend route is ready)
      // await api.post('/policies/create', { tier: formData.tier }, {
      //   headers: { Authorization: `Bearer ${realToken}` }
      // });

      toast.success('Registration successful! Welcome to GigShield.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col pt-12 pb-20 px-4 font-sans transition-colors duration-300">
      <div className="max-w-3xl w-full mx-auto bg-card rounded-2xl shadow-xl border border-border">
        
        {/* Header Progress Tracker */}
        <div className="bg-primary rounded-t-2xl px-10 py-8 text-primary-foreground border-b border-border shadow-inner">
          <h2 className="text-3xl font-black mb-6 tracking-tight">Complete Your Profile</h2>
          <div className="flex items-center justify-between relative px-2">
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-primary-foreground/20 rounded-full"></div>
            <div className={`absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-accent rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(255,255,0,0.5)]`} style={{ width: `${((step - 1) / 3) * 100}%` }}></div>
            
            {[1, 2, 3, 4].map(num => (
              <div key={num} className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center font-black text-sm transition-all duration-300 ${step >= num ? 'bg-accent text-accent-foreground scale-110 shadow-lg' : 'bg-primary-foreground/30 text-primary-foreground/50'}`}>
                {num}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-[10px] sm:text-xs mt-4 font-black uppercase tracking-widest opacity-80">
            <span className={step >= 1 ? 'text-accent' : ''}>Personal</span>
            <span className={step >= 2 ? 'text-accent' : ''}>Work Profile</span>
            <span className={step >= 3 ? 'text-accent' : ''}>Payment</span>
            <span className={step >= 4 ? 'text-accent' : ''}>Plan</span>
          </div>
        </div>

        <div className="p-10 relative">
          {step === 1 && (
            <div className="space-y-6 animate-fadeIn relative z-20">
              <div className="flex items-baseline gap-2 mb-8">
                <h3 className="text-2xl font-black text-foreground">Personal Details</h3>
                <div className="h-1 w-12 bg-accent rounded-full"></div>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-black text-foreground uppercase tracking-wider">Full Name</label>
                <input 
                  required 
                  type="text" 
                  name="name" 
                  value={formData.name} 
                  onChange={handleChange} 
                  className="w-full px-5 py-4 bg-input/10 border-2 border-border rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all text-lg font-bold text-foreground placeholder:text-muted-foreground/40" 
                  placeholder="Enter your name" 
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="space-y-2 relative city-selector-container z-50">
                  <label className="block text-sm font-black text-foreground uppercase tracking-wider">City</label>
                    <div className="relative group">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl opacity-40">🏙️</span>
                      <input
                        type="text"
                        value={citySearch || formData.city}
                        onChange={(e) => {
                          setCitySearch(e.target.value);
                          setShowCityDropdown(true);
                        }}
                        onFocus={() => setShowCityDropdown(true)}
                        className="w-full pl-12 pr-5 py-4 bg-input/10 border-2 border-border rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all text-lg font-black text-foreground placeholder:text-muted-foreground/30"
                        placeholder="Type to search your city..."
                      />
                    </div>
                    {showCityDropdown && (
                      <div className="absolute z-50 w-full mt-2 bg-background border-2 border-border rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.2)] max-h-80 overflow-y-auto animate-fadeIn">
                        {/* Search bar inside dropdown */}
                        <div className="sticky top-0 bg-card p-3 border-b border-border/50 z-20">
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm opacity-40">🔍</span>
                            <input
                              autoFocus
                              type="text"
                              value={citySearch}
                              onChange={(e) => setCitySearch(e.target.value)}
                              className="w-full pl-9 pr-4 py-2 bg-muted/30 border border-border/50 rounded-lg text-sm font-bold focus:border-accent outline-none"
                              placeholder="Search all cities..."
                            />
                          </div>
                        </div>

                        {!citySearch && (
                          <>
                            <div className="p-2 border-b border-border/50 text-[10px] font-black uppercase tracking-widest opacity-40 px-4 py-2 bg-muted/5">Suggested</div>
                            {suggestedCities.map(c => (
                              <div 
                                key={c} 
                                onClick={() => {
                                  setFormData(p => ({ ...p, city: c }));
                                  setCitySearch('');
                                  setShowCityDropdown(false);
                                }}
                                className={`px-5 py-3 hover:bg-accent/10 cursor-pointer font-bold transition-colors border-b border-border/20 last:border-0 ${formData.city === c ? 'bg-accent/5 text-accent border-l-4 border-l-accent' : 'text-foreground'}`}
                              >
                                {c}
                              </div>
                            ))}
                            <div className="p-2 border-b border-border/50 text-[10px] font-black uppercase tracking-widest opacity-40 px-4 py-2 mt-2 bg-muted/5">Browse All</div>
                          </>
                        )}
                        {!!citySearch && (
                          <div className="p-2 border-b border-border/50 text-[10px] font-black uppercase tracking-widest opacity-40 px-4 py-2 bg-muted/5">Search Results</div>
                        )}
                        {allCities
                          .filter(c => c.toLowerCase().includes(citySearch.toLowerCase()) && (citySearch ? true : !suggestedCities.includes(c)))
                          .slice(0, 50)
                          .map(c => (
                            <div 
                              key={c} 
                              onClick={() => {
                                setFormData(p => ({ ...p, city: c }));
                                setCitySearch('');
                                setShowCityDropdown(false);
                              }}
                              className={`px-5 py-3 hover:bg-accent/10 cursor-pointer font-bold transition-colors border-b border-border/20 last:border-0 ${formData.city === c ? 'bg-accent/5 text-accent border-l-4 border-l-accent' : 'text-foreground'}`}
                            >
                              {c}
                            </div>
                          ))}
                        
                        {(allCities.filter(c => c.toLowerCase().includes(citySearch.toLowerCase())).length === 0) && (
                          <div className="px-5 py-10 text-center text-muted-foreground italic font-medium">
                            No cities found matching "{citySearch}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                <div className="space-y-2 relative">
                  <label className="block text-sm font-black text-foreground uppercase tracking-wider">
                    Delivery Zone {fetchingZones && <span className="animate-spin text-xs inline-block ml-2">⏳</span>}
                  </label>
                  <select 
                    name="zoneId" 
                    value={formData.zoneId} 
                    onChange={handleChange} 
                    className="w-full px-5 py-4 bg-input/10 border-2 border-border rounded-xl focus:border-accent bg-white text-lg font-bold text-foreground appearance-none disabled:opacity-50 shadow-sm cursor-pointer" 
                    disabled={fetchingZones || zones.length === 0}
                  >
                    {zones.length === 0 ? <option value="">No zones found</option> : zones.map(z => <option key={z._id} value={z._id}>{z.name}</option>)}
                  </select>
                </div>
              </div>
              
              { !fetchingZones && zones.length === 0 && formData.city && (
                <div className="mt-4 p-5 bg-secondary/5 border border-secondary/20 rounded-xl animate-fadeIn">
                  <div className="flex items-start gap-3">
                    <span className="text-2xl">📍</span>
                    <div>
                      <h4 className="font-black text-foreground text-sm uppercase">No coverage in {formData.city} yet</h4>
                      <p className="text-xs text-muted-foreground font-bold mt-1 leading-relaxed">
                        GigShield isn't active in your city yet. <button onClick={() => toast.success(`We've noted your interest in ${formData.city}!`)} className="text-secondary font-black underline hover:opacity-80">Request my city</button> to get notified when we launch!
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8 animate-fadeIn">
              <div className="flex items-baseline gap-2 mb-8">
                <h3 className="text-2xl font-black text-foreground">Work Profile</h3>
                <div className="h-1 w-12 bg-accent rounded-full"></div>
              </div>
              <div className="space-y-4">
                <label className="block text-sm font-black text-foreground uppercase tracking-wider">Delivery Platform</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <button onClick={() => setFormData(p=>({...p, platform: 'zomato'}))} className={`py-6 rounded-2xl border-2 font-black text-lg sm:text-base transition-all flex flex-col items-center justify-center gap-3 group ${formData.platform === 'zomato' ? 'border-red-500 bg-red-500/10 text-red-600 scale-[1.02] shadow-[0_0_20px_rgba(239,68,68,0.2)]' : 'border-border text-muted-foreground hover:border-red-500/40 bg-card hover:bg-red-500/5'}`}>
                    <MdDeliveryDining className={`text-4xl transition-all duration-300 ${formData.platform === 'zomato' ? 'scale-110 drop-shadow-md text-red-500' : 'opacity-50 group-hover:opacity-80 group-hover:scale-105 group-hover:text-red-500'}`} />
                    Zomato
                  </button>
                  <button onClick={() => setFormData(p=>({...p, platform: 'swiggy'}))} className={`py-6 rounded-2xl border-2 font-black text-lg sm:text-base transition-all flex flex-col items-center justify-center gap-3 group ${formData.platform === 'swiggy' ? 'border-orange-500 bg-orange-500/10 text-orange-600 scale-[1.02] shadow-[0_0_20px_rgba(249,115,22,0.2)]' : 'border-border text-muted-foreground hover:border-orange-500/40 bg-card hover:bg-orange-500/5'}`}>
                    <MdOutlineTakeoutDining className={`text-4xl transition-all duration-300 ${formData.platform === 'swiggy' ? 'scale-110 drop-shadow-md text-orange-500' : 'opacity-50 group-hover:opacity-80 group-hover:scale-105 group-hover:text-orange-500'}`} />
                    Swiggy
                  </button>
                  <button onClick={() => setFormData(p=>({...p, platform: 'blinkit'}))} className={`py-6 rounded-2xl border-2 font-black text-lg sm:text-base transition-all flex flex-col items-center justify-center gap-3 group ${formData.platform === 'blinkit' ? 'border-yellow-400 bg-yellow-400/10 text-yellow-600 scale-[1.02] shadow-[0_0_20px_rgba(250,204,21,0.2)]' : 'border-border text-muted-foreground hover:border-yellow-400/40 bg-card hover:bg-yellow-400/5'}`}>
                    <FaShoppingBasket className={`text-4xl transition-all duration-300 ${formData.platform === 'blinkit' ? 'scale-110 drop-shadow-md text-yellow-500' : 'opacity-50 group-hover:opacity-80 group-hover:scale-105 group-hover:text-yellow-500'}`} />
                    Blinkit
                  </button>
                  <button onClick={() => setFormData(p=>({...p, platform: 'zepto'}))} className={`py-6 rounded-2xl border-2 font-black text-lg sm:text-base transition-all flex flex-col items-center justify-center gap-3 group ${formData.platform === 'zepto' ? 'border-purple-500 bg-purple-500/10 text-purple-600 scale-[1.02] shadow-[0_0_20px_rgba(168,85,247,0.2)]' : 'border-border text-muted-foreground hover:border-purple-500/40 bg-card hover:bg-purple-500/5'}`}>
                    <FaBolt className={`text-4xl transition-all duration-300 ${formData.platform === 'zepto' ? 'scale-110 drop-shadow-md text-purple-500' : 'opacity-50 group-hover:opacity-80 group-hover:scale-105 group-hover:text-purple-500'}`} />
                    Zepto
                  </button>
                </div>
              </div>
              <div className="space-y-2 relative">
                <label className="block text-sm font-black text-foreground uppercase tracking-wider">Platform ID (Optional)</label>
                <div className="relative group">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-xl opacity-40 group-focus-within:opacity-100 group-focus-within:text-accent group-focus-within:scale-110 transition-all">
                    <FaIdCard />
                  </span>
                  <input 
                    type="text" 
                    name="platformWorkerId" 
                    value={formData.platformWorkerId} 
                    onChange={handleChange} 
                    className="w-full pl-14 pr-5 py-4 bg-input/10 border-2 border-border rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all text-lg font-bold text-foreground placeholder:text-muted-foreground/40" 
                    placeholder="E.g. Z-123456" 
                  />
                </div>
              </div>
              <div className="space-y-5 mt-4 p-6 sm:p-8 rounded-2xl bg-secondary/5 border-2 border-secondary/10 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/10 rounded-bl-full -z-10 mix-blend-multiply"></div>
                <label className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm font-black text-foreground uppercase tracking-wider">
                  <div className="flex items-center gap-3 z-10">
                    <span className="text-2xl p-2 bg-background text-accent rounded-xl border border-border shadow-sm">
                      <FaWallet />
                    </span>
                    Avg. Weekly Income
                  </div>
                  <span className="text-2xl sm:text-3xl font-black text-secondary-foreground bg-background px-6 py-3 rounded-xl border-2 border-secondary/20 shadow-md transform hover:scale-105 transition-transform">
                    ₹{parseInt(formData.avgWeeklyIncome).toLocaleString('en-IN')}
                  </span>
                </label>
                <div className="relative pt-4 z-10">
                  <input 
                    type="range" 
                    name="avgWeeklyIncome" 
                    min="1000" 
                    max="10000" 
                    step="500" 
                    value={formData.avgWeeklyIncome} 
                    onChange={handleChange} 
                    className="w-full h-4 bg-background border border-border rounded-full appearance-none cursor-pointer accent-secondary hover:accent-secondary-foreground transition-all focus:outline-none focus:ring-4 focus:ring-secondary/20 shadow-inner" 
                  />
                  <div className="flex justify-between text-xs font-black text-muted-foreground tracking-tighter opacity-60 mt-4">
                    <span className="bg-background px-2 py-1 rounded border border-border/50">MIN ₹1,000</span>
                    <span className="bg-background px-2 py-1 rounded border border-border/50">MAX ₹10,000</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8 animate-fadeIn">
              <div className="flex items-baseline gap-2 mb-8">
                <h3 className="text-2xl font-black text-foreground">Payment Setup</h3>
                <div className="h-1 w-12 bg-accent rounded-full"></div>
              </div>
              <div className="bg-secondary/5 p-4 sm:p-5 border-2 border-secondary/10 rounded-2xl text-secondary-foreground shadow-sm relative overflow-hidden flex gap-4 items-center">
                <div className="absolute top-0 right-0 w-24 h-24 bg-secondary/10 rounded-bl-full -z-10 mix-blend-multiply"></div>
                <div className="text-2xl shrink-0 p-2.5 bg-background rounded-xl border border-secondary/20 shadow-sm z-10 hidden sm:block">
                  <FaBolt className="text-secondary" />
                </div>
                <div className="z-10 flex flex-col space-y-2">
                  <p className="text-xs sm:text-sm font-bold leading-snug">
                    GigShield auto-disburses payouts to your UPI ID when extreme weather disrupts your zone.
                  </p>
                  <span className="text-secondary-foreground flex items-center gap-2 bg-secondary/10 px-2.5 py-1 rounded-md border border-secondary/20 font-black text-[10px] sm:text-xs tracking-wide w-fit">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-accent"></span>
                    </span>
                    INSTANT PAYOUTS — NO CLAIMS NEEDED
                  </span>
                </div>
              </div>
              <div className="space-y-3 pt-2 relative">
                <label className="block text-sm font-black text-foreground uppercase tracking-wider">Your UPI ID</label>
                <div className="relative group">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-xl opacity-40 group-focus-within:opacity-100 group-focus-within:scale-110 group-focus-within:text-accent transition-all">
                    <FaMobileAlt />
                  </span>
                  <input 
                    type="text" 
                    name="upiId" 
                    value={formData.upiId} 
                    onChange={handleChange} 
                    className="w-full pl-14 pr-16 py-4 bg-input/10 border-2 border-border rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all text-xl font-mono font-black text-foreground placeholder:text-muted-foreground/30 shadow-inner" 
                    placeholder="username@bank" 
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <span className="bg-background border-2 border-border rounded-lg px-2 py-1 text-xs font-black text-muted-foreground opacity-50 select-none hidden sm:block">UPI</span>
                  </div>
                </div>
              </div>
              <p className="flex justify-center items-center gap-2 text-[10px] sm:text-xs text-muted-foreground font-black tracking-widest opacity-60 uppercase pt-4">
                <FaLock className="text-accent" /> Securely handled via Razorpay & Axis Bank
              </p>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-8 animate-fadeIn">
              <div className="flex items-baseline gap-2 mb-8">
                <h3 className="text-2xl font-black text-foreground">Choose Protection</h3>
                <div className="h-1 w-12 bg-accent rounded-full"></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <TierCard 
                  tier={{ id: 'basic', premium: 29, benefitCap: 500 }}
                  selected={formData.tier === 'basic'}
                  onSelect={() => setFormData(p=>({...p, tier: 'basic'}))}
                  features={[{text: 'Rain & Heat', active: true}, {text: 'Severe AQI', active: false}, {text: 'Platform Outages', active: false}]}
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
                  features={[{text: 'Rain & Heat', active: true}, {text: 'Severe AQI', active: true}, {text: 'Platform Outages', active: true}]}
                />
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-12 pt-8 border-t border-border relative z-10">
            {step > 1 && (
              <button 
                disabled={loading} 
                onClick={handleBack} 
                className="order-2 sm:order-1 flex-1 py-4 px-6 bg-muted text-foreground font-black rounded-xl hover:bg-muted/80 active:scale-95 transition-all text-sm uppercase tracking-widest"
              >
                Go Back
              </button>
            )}
            {step < 4 ? (
              <button 
                disabled={step===1 && (!formData.name || !formData.zoneId)} 
                onClick={handleNext} 
                className="order-1 sm:order-2 flex-[2] py-4 px-6 bg-primary text-primary-foreground font-black rounded-xl hover:opacity-95 active:scale-95 transition-all shadow-lg text-lg border-2 border-primary/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-100 disabled:active:scale-100"
              >
                Next Step →
              </button>
            ) : (
              <button 
                disabled={loading} 
                onClick={handleSubmit} 
                className="order-1 sm:order-2 flex-[3] py-5 px-6 bg-accent text-accent-foreground font-black rounded-xl hover:bg-opacity-90 active:scale-95 transition-all shadow-xl text-xl uppercase tracking-wider border-b-4 border-accent/20 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-opacity-100 disabled:active:scale-100"
              >
                {loading ? 'Activating Coverage...' : 'Confirm & Activate Insurance ✨'}
              </button>
            )}
          </div>

        </div>
      </div>
      <p className="mt-8 text-center text-muted-foreground text-[10px] font-black uppercase tracking-[0.2em] opacity-40">
        Empowering Gig Workers through Parametric Insurance
      </p>
    </div>
  );
};

export default OnboardingPage;
