'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { notFound } from 'next/navigation';
import { useSettings } from '@/lib/useSettings';


export default function AuthPage() {
    // component ke andar:
const settings = useSettings();
if (settings && !settings.loginEnabled) {
  notFound();
}
  const router = useRouter();
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/register', { email, password });
      setStep('otp');
    } catch (e: any) {
      setError(e.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/verify-otp', { email, otp });
      router.push('/');
    } catch (e: any) {
      setError(e.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/login', { email, password });
      router.push('/');
    } catch (e: any) {
      setError(e.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border rounded">
      <h1 className="text-2xl font-bold mb-4">
        {step === 'otp' ? 'Verify OTP' : 'Login / Register'}
      </h1>

      {error && <p className="text-red-500 mb-2">{error}</p>}

      {step === 'credentials' && (
        <>
          <input
            className="border p-2 w-full mb-2"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="border p-2 w-full mb-2"
            placeholder="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              onClick={handleLogin}
              disabled={loading}
              className="bg-blue-600 text-white px-4 py-2 rounded"
            >
              Login
            </button>
            <button
              onClick={handleRegister}
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              Register
            </button>
          </div>
          <p className="text-sm text-gray-500 mt-2">
            New user? Register dabao, OTP terminal mein aayega.
          </p>
        </>
      )}

      {step === 'otp' && (
        <>
          <input
            className="border p-2 w-full mb-2"
            placeholder="6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
          />
          <button
            onClick={handleVerifyOtp}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded"
          >
            Verify
          </button>
          <p className="text-sm text-gray-500 mt-2">
            OTP backend terminal mein print hua hai.
          </p>
        </>
      )}
    </div>
  );
}