import React, { useState } from 'react';
import { Phone, Lock, User as UserIcon, Bike, AlertCircle, Languages, Navigation } from 'lucide-react';
import { api } from '../../api';
import { User } from '../../types';
import { BIR_ALI_NEIGHBORHOODS } from '../../data/neighborhoods';
import { useLanguage } from '../../i18n/LanguageContext';

interface CourierLoginPageProps {
  onSuccess: (user: User) => void;
}

export const CourierLoginPage: React.FC<CourierLoginPageProps> = ({ onSuccess }) => {
  const { lang, toggleLang, t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [neighborhood, setNeighborhood] = useState<string>(BIR_ALI_NEIGHBORHOODS[0]);
  const [vehicleType, setVehicleType] = useState('دراجة نارية');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ phone, password, portal: 'courier' });
        onSuccess(res.user);
      } else {
        const res = await api.register({
          name,
          phone,
          password,
          neighborhood,
          address: neighborhood,
          role: 'delivery',
          portal: 'courier',
          vehicleType,
        });
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError((lang === 'fr' && err?.errorFr) || err?.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const fillCourier = (num: string) => {
    setMode('login');
    setPhone(num);
    setPassword('123456');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
      <header className="border-b border-slate-800 bg-slate-900/80">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-white text-sm">
                {lang === 'ar' ? 'كولني ديسباتش · فضاء عمّال التوصيل' : 'Koulni Dispatch · Portail Livreur'}
              </div>
              <div className="text-[11px] text-slate-400">
                {lang === 'ar' ? 'بئر علي بن خليفة، صفاقس' : 'Bir Ali Ben Khalifa, Sfax'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-teal-400" />
            <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-teal-400 text-xs font-bold mb-2">
            <Navigation className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تطبيق الموزعين المعتمدين' : 'Application Coursiers Agréés'}</span>
          </div>
          <h1 className="text-xl font-black text-white mb-1">
            {mode === 'login'
              ? lang === 'ar'
                ? 'تسجيل دخول عامل التوصيل'
                : 'Connexion Livreur'
              : lang === 'ar'
              ? 'تسجيل عامل توصيل جديد'
              : 'Inscription Nouveau Livreur'}
          </h1>
          <p className="text-xs text-slate-400 mb-5">
            {lang === 'ar'
              ? 'الوصول مخصص لأسطول توصيل كولني لإدارة الطلبات والمسارات والأرباح'
              : 'Accès réservé aux livreurs Koulni pour gérer courses, itinéraires et gains'}
          </p>

          <div className="grid grid-cols-2 bg-slate-950 p-1 rounded-xl mb-5 text-xs font-bold border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg transition ${
                mode === 'login' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.loginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 rounded-lg transition ${
                mode === 'register' ? 'bg-teal-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.registerTab}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-300 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">{t.nameLabel}</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Nom complet'}
                    className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                  <UserIcon className="w-4 h-4 text-slate-500 absolute top-3 rtl:right-3 ltr:left-3" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">{t.phoneLabel}</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="21000111"
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono dir-ltr text-left text-white focus:outline-none focus:border-teal-500"
                />
                <Phone className="w-4 h-4 text-slate-500 absolute top-3 rtl:right-3 ltr:left-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">{t.passwordLabel}</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-teal-500"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute top-3 rtl:right-3 ltr:left-3" />
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'ar' ? 'منطقة التمركز' : 'Zone de départ'}
                  </label>
                  <select
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className="w-full py-2.5 px-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    {BIR_ALI_NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    {lang === 'ar' ? 'وسيلة التوصيل' : 'Véhicule'}
                  </label>
                  <input
                    type="text"
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full py-2.5 px-3 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded-xl text-xs transition disabled:opacity-50"
            >
              {loading
                ? lang === 'ar'
                  ? 'جاري الدخول...'
                  : 'Connexion...'
                : mode === 'login'
                ? lang === 'ar'
                  ? 'دخول لوحة التوصيل'
                  : 'Accéder à mon espace livreur'
                : lang === 'ar'
                ? 'إنشاء حساب الموزع'
                : 'Créer le compte livreur'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-5 pt-4 border-t border-slate-800 space-y-2">
              <div className="text-[11px] font-semibold text-slate-400">
                {lang === 'ar' ? 'حسابات موزعين تجريبية:' : 'Comptes livreurs démo :'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => fillCourier('21000111')}
                  className="py-2 px-2.5 bg-slate-950 border border-slate-800 hover:border-teal-600 rounded-lg text-[11px] font-semibold text-slate-300 transition"
                >
                  {lang === 'ar' ? 'أنور (21000111)' : 'Anouar (21000111)'}
                </button>
                <button
                  type="button"
                  onClick={() => fillCourier('21000222')}
                  className="py-2 px-2.5 bg-slate-950 border border-slate-800 hover:border-teal-600 rounded-lg text-[11px] font-semibold text-slate-300 transition"
                >
                  {lang === 'ar' ? 'حسام (21000222)' : 'Houssem (21000222)'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="py-4 text-center text-[11px] text-slate-500 border-t border-slate-800">
        Koulni Dispatch · {t.citySfax}
      </footer>
    </div>
  );
};
