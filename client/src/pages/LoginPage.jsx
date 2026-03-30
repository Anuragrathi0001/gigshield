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
    <div className="min-h-screen bg-bg flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-primary p-8 text-center text-white">
          <div className="flex justify-center items-center gap-2 mb-2">
            <span className="text-4xl text-accent">🛡️</span>
            <h1 className="text-3xl font-extrabold tracking-tight">GigShield</h1>
          </div>
          <p className="text-primary-100 font-medium opacity-90">Your income. Protected.</p>
        </div>

        <div className="p-8">
          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Mobile Number</label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-gray-500 font-bold">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent focus:ring-0 transition"
                    placeholder="Enter your mobile number"
                    disabled={loading}
                    required
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || phone.length !== 10}
                className="w-full bg-accent text-white font-bold py-3 px-4 rounded-xl hover:bg-opacity-90 transition disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-gray-700">Enter Details</label>
                  <button type="button" onClick={() => setStep(1)} className="text-xs text-primary font-bold hover:underline">
                    Edit Number
                  </button>
                </div>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-accent focus:ring-0 transition text-center tracking-[0.5em] font-bold text-xl"
                  placeholder="000000"
                  disabled={loading}
                  required
                />
                <p className="text-center text-sm text-gray-500 mt-3 font-medium">
                  {timeLeft > 0 ? (
                    <span>Resend OTP in <span className="text-primary font-bold">{Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}</span></span>
                  ) : (
                    <button type="button" onClick={handleSendOtp} className="text-accent font-bold">Resend OTP Now</button>
                  )}
                </p>
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full bg-primary text-white font-bold py-3 px-4 rounded-xl hover:bg-opacity-90 transition disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
