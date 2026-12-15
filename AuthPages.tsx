import { AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { EditorialImage } from '../components/EditorialImage';
import { useAuth } from '../contexts/AuthContext';
import { EDITORIAL_IMAGES } from '../data/options';

const emailSchema = z.string().email('Enter a valid email address.');

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('auth/operation-not-allowed')) {
    return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). Use "Continue with Google" below or enable Email/Password in Firebase Console.';
  }
  if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (msg.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in popup was closed before completing authentication.';
  }
  return msg;
}

function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FAF7F2] grid lg:grid-cols-12">
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to AI FITYSTYLE
          </Link>
        </div>

        <div className="max-w-md w-full mx-auto py-8 space-y-6">
          <div className="space-y-2">
            <p className="font-serif text-xl font-semibold text-[#8B5E4B]">AI FITYSTYLE</p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1917]">{title}</h1>
            <p className="text-sm text-[#57534E]">{subtitle}</p>
          </div>
          {children}
        </div>

        <p className="text-xs text-[#78716C]">
          Private styling workspace · Discover Your Style. Wear Your Confidence.
        </p>
      </div>

      <div className="hidden lg:block lg:col-span-6 p-6">
        <div className="h-full rounded-xl overflow-hidden border border-[#E4DACB] bg-[#F2ECE1]">
          <EditorialImage
            src={EDITORIAL_IMAGES.heroAtelier}
            alt="AI FITYSTYLE editorial studio"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { loginWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedEmail = emailSchema.safeParse(email.trim());
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0].message);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to open your saved color palette, wardrobe curations, and styling history."
    >
      {error && (
        <div className="p-3.5 bg-[#FDF2F2] border border-[#E5B8B8] rounded-lg flex items-start gap-2.5 text-xs text-[#8C2D2D]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={handleGoogle}
        className="w-full py-3 px-4 bg-[#1C1917] text-[#FAF7F2] text-sm font-medium rounded-lg hover:bg-[#332E2A] transition-colors disabled:opacity-60"
      >
        Continue with Google
      </button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#E4DACB]" />
        <span className="mx-3 text-xs text-[#78716C]">or sign in with email</span>
        <div className="flex-grow border-t border-[#E4DACB]" />
      </div>

      <form onSubmit={handleEmailLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#44403C] mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#44403C]">Password</label>
            <Link to="/forgot-password" className="text-xs text-[#8B5E4B] hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-white border border-[#1C1917] text-[#1C1917] text-sm font-medium rounded-lg hover:bg-[#F2ECE1] transition-colors disabled:opacity-60"
        >
          {loading ? 'Signing in...' : 'Sign In with Email'}
        </button>
      </form>

      <p className="text-xs text-[#57534E] text-center">
        New to AI FITYSTYLE?{' '}
        <Link to="/signup" className="font-medium text-[#1C1917] underline underline-offset-4">
          Create your account
        </Link>
      </p>
    </AuthLayout>
  );
}

export function SignUpPage() {
  const { signUpWithEmail, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName.trim()) {
      setError('Please enter your name.');
      return;
    }
    const parsedEmail = emailSchema.safeParse(email.trim());
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0].message);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await signUpWithEmail(email.trim(), password, displayName.trim());
      navigate('/onboarding', { replace: true });
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create Your Atelier"
      subtitle="Start your style journey to unlock AI face, body, and color analysis."
    >
      {error && (
        <div className="p-3.5 bg-[#FDF2F2] border border-[#E5B8B8] rounded-lg flex items-start gap-2.5 text-xs text-[#8C2D2D]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="button"
        disabled={loading}
        onClick={handleGoogle}
        className="w-full py-3 px-4 bg-[#1C1917] text-[#FAF7F2] text-sm font-medium rounded-lg hover:bg-[#332E2A] transition-colors disabled:opacity-60"
      >
        Continue with Google
      </button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#E4DACB]" />
        <span className="mx-3 text-xs text-[#78716C]">or register with email</span>
        <div className="flex-grow border-t border-[#E4DACB]" />
      </div>

      <form onSubmit={handleSignUp} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#44403C] mb-1.5">Full Name</label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Aarav / Maya"
            className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#44403C] mb-1.5">Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#44403C] mb-1.5">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 px-4 bg-white border border-[#1C1917] text-[#1C1917] text-sm font-medium rounded-lg hover:bg-[#F2ECE1] transition-colors disabled:opacity-60"
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="text-xs text-[#57534E] text-center">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-[#1C1917] underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const parsedEmail = emailSchema.safeParse(email.trim());
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle="Enter your account email and we will send password reset instructions."
    >
      {error && (
        <div className="p-3.5 bg-[#FDF2F2] border border-[#E5B8B8] rounded-lg flex items-start gap-2.5 text-xs text-[#8C2D2D]">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {sent ? (
        <div className="p-4 bg-[#F2ECE1] border border-[#DED2C1] rounded-lg space-y-2">
          <div className="flex items-center gap-2 text-sm font-medium text-[#1C1917]">
            <CheckCircle2 className="w-4 h-4 text-[#8B5E4B]" />
            <span>Reset email dispatched</span>
          </div>
          <p className="text-xs text-[#57534E]">
            Check your inbox for a password reset link, then return to sign in.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 bg-white border border-[#D8CBB8] rounded-lg text-sm focus:outline-none focus:border-[#1C1917]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#1C1917] text-[#FAF7F2] text-sm font-medium rounded-lg hover:bg-[#332E2A] transition-colors disabled:opacity-60"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>
      )}

      <p className="text-xs text-[#57534E] text-center">
        <Link to="/login" className="font-medium text-[#1C1917] underline underline-offset-4">
          Return to Sign In
        </Link>
      </p>
    </AuthLayout>
  );
}
