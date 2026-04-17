import React, { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setUser, setToken } from '../redux/authSlice';
import api from '../api/axiosInstance';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    let timer;
    if (step === 2 && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [step, timeLeft]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (phone.length !== 10) return toast.error('Enter a valid 10-digit number');
    
    setLoading(true);
    try {
      await api.post('/auth/send-otp', { phone });
      toast.success('OTP sent successfully!');
      setStep(2);
      setTimeLeft(300);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('Enter a valid 6-digit OTP');

    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { phone, otp });
      
      if (res.data.newUser) {
        // Temp auth for onboarding
        localStorage.setItem('tempToken', res.data.tempToken);
        localStorage.setItem('tempPhone', res.data.phone);
        navigate('/onboarding');
      } else {
        // Full login
        dispatch(setToken(res.data.token));
        dispatch(setUser({ ...res.data.worker, role: res.data.role }));
        
        if (res.data.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/dashboard');
        }
      }
      toast.success('Verified successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center p-4 font-sans transition-colors duration-300">
      <div className="max-w-md w-full bg-card rounded-2xl shadow-2xl overflow-hidden border border-border">
        {/* Header Section */}
        <div className="bg-primary p-10 text-center border-b border-border shadow-inner">
          <div className="flex justify-center items-center gap-3 mb-3">
            <span className="text-5xl drop-shadow-md">🛡️</span>
            <h1 className="text-4xl font-black tracking-tight text-primary-foreground">GigShield</h1>
          </div>
          <p className="text-primary-foreground font-bold text-lg opacity-80">Your income. Protected.</p>
        </div>

        {/* Form Section */}
        <div className="p-10">
          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-8 animate-fadeIn">
              <div className="space-y-4">
                <label className="block text-base font-black text-foreground uppercase tracking-widest opacity-70">Mobile Number</label>
                <div className="flex items-center bg-input/20 border-2 border-border rounded-xl focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/10 transition-all shadow-sm overflow-hidden">
                  <span className="pl-4 pr-2 text-foreground/60 font-black text-xl border-r border-border/50">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 px-4 py-5 bg-transparent outline-none text-xl font-black text-foreground placeholder:text-muted-foreground/30 placeholder:text-sm placeholder:font-black placeholder:uppercase tracking-wider"
                    placeholder="ENTER YOUR PHONE NUMBER"
                    disabled={loading}
                    required
                  />
                </div>
                <p className="text-sm text-muted-foreground font-bold italic">Use your registered Zomato/Swiggy number.</p>
              </div>

              <button
                type="submit"
                disabled={loading || phone.length !== 10}
                className="w-full bg-accent text-accent-foreground font-black text-lg py-4 px-6 rounded-xl hover:bg-opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 shadow-lg border-2 border-accent/20"
              >
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-8 animate-fadeIn">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="block text-base font-bold text-foreground">Verify Identity</label>
                  <button type="button" onClick={() => setStep(1)} className="text-sm text-secondary font-bold hover:underline underline-offset-4">
                    Edit Number
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-4 py-5 bg-input/20 border-2 border-border rounded-xl focus:border-accent focus:ring-4 focus:ring-accent/10 transition-all text-center tracking-[0.8em] font-mono font-black text-3xl text-foreground placeholder:text-muted-foreground/30 shadow-inner"
                    placeholder="000000"
                    disabled={loading}
                    required
                  />
                </div>
                <p className="text-center text-sm font-semibold mt-4">
                  {timeLeft > 0 ? (
                    <span className="text-muted-foreground">Resend OTP in <span className="text-secondary font-bold font-mono">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span></span>
                  ) : (
                    <button type="button" onClick={handleSendOtp} className="text-accent-foreground font-bold hover:scale-105 transition-transform">Resend OTP Now</button>
                  )}
                </p>
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full bg-primary text-primary-foreground font-black text-lg py-4 px-6 rounded-xl hover:bg-opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 shadow-lg border-2 border-primary/20"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
            </form>
          )}
        </div>
      </div>
      <p className="mt-8 text-muted-foreground text-xs font-medium uppercase tracking-widest opacity-60">
        &copy; 2026 GigShield Insurance India
      </p>
    </div>
  );

};

export default LoginPage;
