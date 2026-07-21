import { useState, useEffect } from 'react';
import Head from 'next/head';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '@/store';
import { setCredentials } from '@/store/authSlice';
import axios from 'axios';
import { User, Lock, Camera, AlertCircle, CheckCircle2 } from 'lucide-react';
import Layout from '@/components/Layout';
import FaceScanModal from '@/components/FaceScanModal';

export default function Profile() {
  const { user, token, refreshToken } = useSelector((state: RootState) => state.auth);
  const dispatch = useDispatch();
  
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState('');
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  const apiBaseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5120';

  const axiosInstance = axios.create({
    baseURL: apiBaseURL,
    headers: { Authorization: `Bearer ${token}` }
  });

  useEffect(() => {
    const fetchProfileInfo = async () => {
      try {
        const response = await axiosInstance.get('/api/profile/info');
        const { firstName: fName, lastName: lName, phone: ph } = response.data;
        if (fName) setFirstName(fName);
        if (lName) setLastName(lName);
        if (ph) setPhone(ph);
      } catch (err) {
        console.error('Failed to fetch profile info:', err);
      }
    };

    if (token) {
      fetchProfileInfo();
    }
  }, [token]);

  const handleUpdateInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosInstance.put('/api/profile/info', { firstName, lastName, phone });
      
      if (user) {
        dispatch(
          setCredentials({
            token: token!,
            refreshToken: refreshToken!,
            user: {
              ...user,
              firstName,
              lastName,
            },
          })
        );
      }

      setMessage({ type: 'success', text: 'Profile information updated successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile.' });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axiosInstance.post('/api/profile/change-password', { currentPassword, newPassword });
      setMessage({ type: 'success', text: 'Password changed successfully.' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' });
    }
  };

  const handleRegisterFace = async (descriptor: Float32Array) => {
    try {
      await axiosInstance.post('/api/auth/register-face', {
        faceDescriptor: Array.from(descriptor)
      });
      setMessage({ type: 'success', text: 'FaceID registered successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to register FaceID.' });
      throw err;
    }
  };

  return (
    <Layout title="My Profile">
      <Head>
        <title>My Profile | WorkDesk</title>
      </Head>

      <div className="p-8 max-w-5xl mx-auto font-sans">
        <h1 className="text-3xl font-bold text-slate-100 font-outfit mb-8">My Profile</h1>

        {message && (
          <div className={`mb-6 flex items-center p-4 rounded-xl border ${message.type === 'success' ? 'bg-green-500/10 border-green-500/20 text-green-400' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
            {message.type === 'success' ? <CheckCircle2 className="mr-3 h-5 w-5" /> : <AlertCircle className="mr-3 h-5 w-5" />}
            {message.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Personal Info */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-200 mb-6 flex items-center">
                <User className="mr-2 h-5 w-5 text-purple-400" />
                Personal Information
              </h2>
              
              <form onSubmit={handleUpdateInfo} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">First Name</label>
                    <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} required className="w-full h-11 bg-slate-950 border border-slate-800 rounded-lg px-4 text-slate-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-400 mb-1">Last Name</label>
                    <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} required className="w-full h-11 bg-slate-950 border border-slate-800 rounded-lg px-4 text-slate-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Phone Number</label>
                  <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="w-full h-11 bg-slate-950 border border-slate-800 rounded-lg px-4 text-slate-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Email Address</label>
                  <input type="email" value={user?.email || ''} disabled className="w-full h-11 bg-slate-950/50 border border-slate-800/50 rounded-lg px-4 text-slate-500 cursor-not-allowed" />
                </div>
                
                <div className="pt-4">
                  <button type="submit" className="bg-purple-600 hover:bg-purple-500 text-white px-6 py-2.5 rounded-lg font-medium transition-all shadow-lg shadow-purple-600/20 active:scale-95">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>

            {/* Change Password */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-200 mb-6 flex items-center">
                <Lock className="mr-2 h-5 w-5 text-purple-400" />
                Security
              </h2>
              
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">Current Password</label>
                  <input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} required className="w-full h-11 bg-slate-950 border border-slate-800 rounded-lg px-4 text-slate-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-400 mb-1">New Password</label>
                  <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={8} className="w-full h-11 bg-slate-950 border border-slate-800 rounded-lg px-4 text-slate-200 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none transition-all" />
                </div>
                
                <div className="pt-4">
                  <button type="submit" className="bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 px-6 py-2.5 rounded-lg font-medium transition-all active:scale-95">
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Biometrics Sidebar */}
          <div className="space-y-8">
            <div className="bg-gradient-to-b from-purple-900/40 to-slate-900 border border-purple-500/20 rounded-2xl p-6 shadow-lg text-center">
              <div className="mx-auto h-16 w-16 bg-purple-500/20 rounded-2xl flex items-center justify-center mb-4 border border-purple-500/30">
                <Camera className="h-8 w-8 text-purple-400" />
              </div>
              <h2 className="text-xl font-semibold text-slate-200 mb-2">FaceID Authentication</h2>
              <p className="text-slate-400 text-sm mb-6">
                Register your face for lightning-fast, secure logins without needing your password.
              </p>
              <button 
                onClick={() => setIsFaceModalOpen(true)}
                className="w-full bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-xl font-semibold shadow-lg shadow-purple-600/30 transition-all active:scale-95"
              >
                Register FaceID
              </button>
            </div>
          </div>

        </div>
      </div>

      <FaceScanModal 
        isOpen={isFaceModalOpen} 
        onClose={() => setIsFaceModalOpen(false)} 
        onScanSuccess={handleRegisterFace}
        title="Register FaceID"
      />
    </Layout>
  );
}
