import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { getApiErrorMessage } from '../lib/api.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    institution: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="pp-card p-7 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Start analyzing GitHub repositories and exporting clean documentation.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="reg-name" className="pp-label">Full Name</label>
            <input
              id="reg-name"
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Priya Nair"
              className="pp-input"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="pp-label">Email Address</label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={handleChange('email')}
              placeholder="priya@college.edu"
              className="pp-input"
            />
          </div>

          <div>
            <label htmlFor="reg-inst" className="pp-label">College / University (Optional)</label>
            <input
              id="reg-inst"
              type="text"
              value={form.institution}
              onChange={handleChange('institution')}
              placeholder="e.g. National Institute of Technology"
              className="pp-input"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="pp-label">Password</label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={form.password}
              onChange={handleChange('password')}
              placeholder="At least 8 characters"
              className="pp-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="pp-btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#0F766E] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
