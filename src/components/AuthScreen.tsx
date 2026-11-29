import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Smartphone, Laptop, ShieldCheck } from 'lucide-react';
import {
  auth,
  createUserWithEmailAndPassword,
  getAuthErrorMessage,
  signInWithEmailAndPassword,
} from '../lib/firebase';

export const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Sila masukkan emel dan kata laluan.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string };
      setError(getAuthErrorMessage(firebaseErr?.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#dce5e0] rounded-2xl overflow-hidden shadow-sm">
        {/* Left editorial panel */}
        <div className="lg:col-span-5 bg-[#173b35] text-white p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <div className="font-display text-2xl font-extrabold tracking-tight text-white">
              MyExpense
            </div>
            <p className="mt-3 text-sm text-white/80 leading-relaxed">
              Sistem pengurusan kewangan peribadi dan keluarga dengan penyegerakan automatik Cloud Firestore.
            </p>
          </div>

          <div className="mt-8 space-y-4 text-sm text-white/85">
            <div className="flex items-start gap-3">
              <Smartphone className="w-4 h-4 mt-0.5 shrink-0 text-[#74c69d]" />
              <span>Rekod terus daripada telefon pintar di mana sahaja.</span>
            </div>
            <div className="flex items-start gap-3">
              <Laptop className="w-4 h-4 mt-0.5 shrink-0 text-[#74c69d]" />
              <span>Semak laporan terperinci dan eksport Excel atau CSV di komputer.</span>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-[#74c69d]" />
              <span>Data dilindungi mengikut akaun pengguna berdaftar sahaja.</span>
            </div>
          </div>

          <p className="mt-8 pt-5 border-t border-white/15 text-xs text-white/70 leading-relaxed">
            Gunakan emel dan kata laluan akaun keluarga yang sama pada telefon dan komputer supaya semua rekod Suami dan Isteri disegerakkan.
          </p>
        </div>

        {/* Right form panel */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-1 p-1 bg-[#f0f4f1] rounded-xl mb-6 w-fit">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                mode === 'login'
                  ? 'bg-white text-[#173b35] shadow-xs'
                  : 'text-[#5b6b63] hover:text-[#182420]'
              }`}
            >
              Log Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[40px] px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register'
                  ? 'bg-white text-[#173b35] shadow-xs'
                  : 'text-[#5b6b63] hover:text-[#182420]'
              }`}
            >
              Daftar Akaun Baru
            </button>
          </div>

          <h1 className="font-display text-2xl font-bold text-[#182420] tracking-tight">
            {mode === 'login' ? 'Log masuk ke akaun keluarga' : 'Daftar akaun keluarga'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5b6b63]">
            {mode === 'login'
              ? 'Masukkan emel dan kata laluan anda untuk memulakan penyegerakan.'
              : 'Cipta akaun baharu dengan kata laluan sekurang-kurangnya 6 aksara.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold text-[#47564f] mb-1.5"
              >
                Alamat Emel
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#73827a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@emel.com"
                  className="w-full min-h-[46px] pl-10 pr-4 py-2.5 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:ring-2 focus:ring-[#173b35]/20 focus:border-[#173b35]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-semibold text-[#47564f] mb-1.5"
              >
                Kata Laluan
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#73827a] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sekurang-kurangnya 6 aksara"
                  className="w-full min-h-[46px] pl-10 pr-12 py-2.5 text-sm bg-white border border-[#d6e0da] rounded-xl text-[#182420] placeholder:text-[#96a39c] focus:outline-none focus:ring-2 focus:ring-[#173b35]/20 focus:border-[#173b35]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata laluan' : 'Tunjuk kata laluan'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#64756d] hover:text-[#182420] rounded-lg"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] bg-[#173b35] hover:bg-[#1f4d45] disabled:opacity-60 text-white font-semibold text-sm rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173b35] focus-visible:ring-offset-2"
            >
              {loading
                ? 'Sedang diproses...'
                : mode === 'login'
                ? 'Log Masuk'
                : 'Daftar Akaun Keluarga'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
