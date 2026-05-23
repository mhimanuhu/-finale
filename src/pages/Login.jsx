import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Lock, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';
import { Spinner } from '../components/Spinner';

// Demo credentials mapping
const DEMO_CREDENTIALS = {
  admin: { email: 'admin@stadiumiq.com', password: 'demo' },
  security: { email: 'security@stadiumiq.com', password: 'demo' },
  volunteer: { email: 'volunteer1@stadiumiq.com', password: 'demo' },
  fan: { email: 'fan@stadiumiq.com', password: 'demo' },
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email);
      // login already redirects based on role
    } catch (err) {
      setError('Invalid credentials');
    }
    setLoading(false);
  };

  const handleDemo = async (role) => {
    const cred = DEMO_CREDENTIALS[role];
    setEmail(cred.email);
    setPassword(cred.password);
    setLoading(true);
    try {
      await login(cred.email);
    } catch (err) {
      setError('Demo login failed');
    }
    setLoading(false);
  };

  return (
    <div className="relative flex items-center justify-center min-h-screen bg-bg-dark overflow-hidden">
      {/* Animated radial gradient background */}
      <motion.div
        className="absolute inset-0"
        animate={{ opacity: [0.6, 0.4, 0.6] }}
        transition={{ repeat: Infinity, duration: 8, ease: 'easeInOut' }}
        style={{
          background: 'radial-gradient(circle at 50% 50%, #00d4ff, #050508)',
          backgroundSize: '200% 200%',
        }}
      />

      {/* LIVE badge */}
      <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-ops-red text-white px-3 py-1 rounded-full animate-pulse">
        LIVE
      </div>

      {/* Match ticker */}
      <div className="absolute top-4 left-0 right-0 text-center text-ops-cyan whitespace-nowrap overflow-x-hidden">
        <div className="animate-marquee inline-block">
          IND vs AUS • WANKHEDE STADIUM • MATCH DAY 3
        </div>
      </div>

      {/* Stadium silhouette background */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 200 200"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ opacity: 0.07 }}
      >
        <path
          d="M10 150 L190 150 L190 50 L10 50 Z"
          fill="currentColor"
          className="text-ops-cyan"
        />
        {/* simple oval field */}
        <ellipse cx="100" cy="100" rx="60" ry="40" fill="currentColor" className="text-ops-green" />
      </svg>

      {/* Card */}
      <div className="relative z-10 w-full max-w-[420px] bg-gray-900/80 backdrop-blur-lg rounded-xl shadow-xl p-8 space-y-6">
        <h1 className="text-3xl text-center font-heading text-white mb-4">STADIUM<span className="text-ops-cyan">IQ</span></h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-ops-cyan" size={20} />
            <input
              type="email"
              placeholder="Email"
              className="w-full pl-10 pr-4 py-2 bg-gray-800 text-white rounded focus:outline-none focus:ring-2 focus:ring-ops-cyan font-mono"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-ops-cyan" size={20} />
            <input
              type={showPwd ? 'text' : 'password'}
              placeholder="Password"
              className="w-full pl-10 pr-10 py-2 bg-gray-800 text-white rounded focus:outline-none focus:ring-2 focus:ring-ops-cyan font-mono"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {showPwd ? (
              <EyeOff
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-ops-cyan cursor-pointer"
                size={20}
                onClick={() => setShowPwd(false)}
              />
            ) : (
              <Eye
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-ops-cyan cursor-pointer"
                size={20}
                onClick={() => setShowPwd(true)}
              />
            )}
          </div>
          {error && (
            <div className="text-ops-red text-sm text-center animate-shake">{error}</div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center bg-ops-cyan hover:bg-ops-cyan/90 text-black font-bold py-2 rounded transition-colors disabled:opacity-50"
          >
            {loading ? <Spinner /> : 'SIGN IN'}
          </button>
        </form>
        <div className="text-center mt-4">
          <p className="text-gray-400 mb-2">Quick Demo Access</p>
          <div className="flex flex-wrap gap-2 justify-center">
            {Object.keys(DEMO_CREDENTIALS).map((role) => (
              <button
                key={role}
                onClick={() => handleDemo(role)}
                className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-white rounded text-sm flex items-center gap-1"
              >
                {role === 'admin' && '👑'}
                {role === 'security' && '🛡️'}
                {role === 'volunteer' && '🦺'}
                {role === 'fan' && '🎟️'}
                {role.charAt(0).toUpperCase() + role.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <footer className="text-xs text-center text-gray-500 mt-6">
          StadiumIQ v2.0 • Powered by Gemini AI • Not for public distribution
        </footer>
      </div>
    </div>
  );
}
