import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowRight, ArrowLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const navigate = useNavigate();
  const { login, register, startDemoSession, loading, mockMode } = useAuth();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('ops.admin@responseswarm.org');
  const [password, setPassword] = useState('command-demo-2026');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }
    if (mode === 'register' && !name.trim()) {
      setError('Please enter your operator name.');
      return;
    }

    const res =
      mode === 'login'
        ? await login({ email: email.trim(), password })
        : await register({ name: name.trim(), email: email.trim(), password });

    if (res.success) {
      navigate('/app');
    } else {
      setError(res.error || 'Authentication failed.');
    }
  };

  const handleQuickDemo = () => {
    startDemoSession();
    navigate('/app');
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col justify-between px-5 py-8">
      <div className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to 3D Landing</span>
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-8">
        <div className="glass-surface rounded-2xl p-7 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">Command Center Access</h1>
              <p className="text-xs text-slate-400">
                {mockMode ? 'Demo mode active · Instant operator access' : 'Live backend authentication'}
              </p>
            </div>
          </div>

          {mockMode && (
            <div className="p-3.5 rounded-lg bg-cyan-500/10 border border-cyan-500/30 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-cyan-200">Demo Session Ready</span>
                <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                  Demo data
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Enter immediately with simulated disaster requests, fleet telemetry, and 7 AI agents.
              </p>
              <button
                type="button"
                onClick={handleQuickDemo}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                <span>Enter Demo Command Center</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="flex gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'login' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                mode === 'register' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Register Operator
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="op-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Operator Name
                </label>
                <input
                  id="op-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Elena Rostova"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="op-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                Work Email
              </label>
              <input
                id="op-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="op-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                id="op-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#070B14] border border-slate-700 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading
                ? 'Authenticating...'
                : mode === 'login'
                  ? 'Sign In to Command Center'
                  : 'Create Operator Account'}
            </button>
          </form>
        </div>
      </div>

      <p className="text-center text-xs text-slate-500">
        Emergency Response Swarm · Human-in-the-loop disaster logistics platform
      </p>
    </div>
  );
}
