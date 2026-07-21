import { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/router';
import Head from 'next/head';
import axios from 'axios';
import { setCredentials } from '@/store/authSlice';
import { Lock, Mail, Server, Activity, ArrowRight, ScanFace } from 'lucide-react';
import FaceScanModal from '@/components/FaceScanModal';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    const savedEmail = localStorage.getItem('lastEmail');
    if (savedEmail) {
      setEmail(savedEmail);
    }
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const apiBaseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5120';
      const response = await axios.post(`${apiBaseURL}/api/auth/login`, {
        email,
        password,
      });

      localStorage.setItem('lastEmail', email);

      const { accessToken, refreshToken, email: uEmail, firstName, lastName, role, permissions, menuItems } = response.data;

      dispatch(
        setCredentials({
          token: accessToken,
          refreshToken,
          user: { email: uEmail, firstName, lastName, role, permissions, menuItems },
        })
      );

      router.push('/');
    } catch (err: any) {
      if (isMountedRef.current) {
        setError(
          err.response?.data?.message || 'Login failed. Please check your connection and credentials.'
        );
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  const handleFaceLogin = async (descriptor: Float32Array) => {
    if (!email) {
      setError("Please enter your email before using FaceID.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const apiBaseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5120';
      const response = await axios.post(`${apiBaseURL}/api/auth/login-face`, {
        email,
        faceDescriptor: Array.from(descriptor),
      });

      localStorage.setItem('lastEmail', email);

      const { accessToken, refreshToken, email: uEmail, firstName, lastName, role, permissions, menuItems } = response.data;

      dispatch(
        setCredentials({
          token: accessToken,
          refreshToken,
          user: { email: uEmail, firstName, lastName, role, permissions, menuItems },
        })
      );

      router.push('/');
    } catch (err: any) {
      if (isMountedRef.current) {
        setError(
          err.response?.data?.message || 'FaceID Login failed. Ensure you are registered.'
        );
        setLoading(false);
      }
      throw err;
    }
  };

  return (
    <>
      <Head>
        <title>Sign In | Employee Management Portal</title>
      </Head>
      <div className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-slate-950 font-sans">
        {/* Background Gradients */}
        <div className="absolute top-[-20%] left-[-10%] h-[600px] w-[600px] rounded-full bg-purple-900/20 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] rounded-full bg-violet-800/10 blur-[120px]" />

        {/* Card container */}
        <div className="relative z-10 w-full max-w-md p-4">
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-xl transition-all-300 hover:border-white/15">
            
            {/* Logo and Header */}
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 shadow-lg shadow-purple-600/30">
                <Activity className="h-6 w-6 text-white" />
              </div>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white font-outfit">
                WorkDesk <span className="bg-gradient-to-r from-purple-400 to-violet-400 bg-clip-text text-transparent">Core</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400 font-outfit">
                SaaS Enterprise Workforce Platform
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mt-6 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-center text-xs text-red-400">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Email Address</label>
                <div className="relative mt-1 flex items-center">
                  <Mail className="absolute left-3 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-11 w-full rounded-lg border border-white/10 bg-slate-950/50 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-200 focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Password</label>
                  <a href="#" className="text-xs text-purple-400 hover:text-purple-300">Forgot?</a>
                </div>
                <div className="relative mt-1 flex items-center">
                  <Lock className="absolute left-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-lg border border-white/10 bg-slate-950/50 pl-10 pr-4 text-sm text-white placeholder-slate-600 outline-none transition-all duration-200 focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsFaceModalOpen(true)}
                  className="flex h-11 w-1/3 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/10 text-sm font-semibold text-purple-400 transition-all hover:bg-purple-500/20 active:scale-[0.98]"
                  title="Login with FaceID"
                >
                  <ScanFace className="h-5 w-5" />
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-11 w-2/3 items-center justify-center rounded-lg bg-purple-600 text-sm font-semibold text-white transition-all-300 hover:bg-purple-500 hover:shadow-lg hover:shadow-purple-600/20 active:scale-[0.98] disabled:opacity-50"
                >
                  {loading ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-8 text-center text-xs text-slate-500 border-t border-white/5 pt-6">
              <span className="flex items-center justify-center">
                <Server className="mr-1.5 h-3.5 w-3.5" />
                Connected to local IIS Server
              </span>
            </div>

          </div>
        </div>
      </div>
      
      <FaceScanModal 
        isOpen={isFaceModalOpen} 
        onClose={() => setIsFaceModalOpen(false)} 
        onScanSuccess={handleFaceLogin}
        title="Login with FaceID"
      />
    </>
  );
}
