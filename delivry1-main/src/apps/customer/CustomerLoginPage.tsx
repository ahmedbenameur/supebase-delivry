import React, { useState } from 'react';
import { Phone, Lock, User as UserIcon, MapPin, ArrowLeft, AlertCircle, ShoppingBag, Languages } from 'lucide-react';
import { api } from '../../api';
import { User } from '../../types';
import { BIR_ALI_NEIGHBORHOODS } from '../../data/neighborhoods';
import { useLanguage } from '../../i18n/LanguageContext';

interface CustomerLoginPageProps {
  onSuccess: (user: User) => void;
  onBackToStore?: () => void;
}

export const CustomerLoginPage: React.FC<CustomerLoginPageProps> = ({ onSuccess, onBackToStore }) => {
  const { lang, toggleLang, t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [neighborhood, setNeighborhood] = useState<string>(BIR_ALI_NEIGHBORHOODS[1]);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ phone, password, portal: 'customer' });
        onSuccess(res.user);
      } else {
        const res = await api.register({
          name,
          phone,
          password,
          neighborhood,
          address: address || neighborhood,
          role: 'customer',
          portal: 'customer',
        });
        onSuccess(res.user);
      }
    } catch (err: any) {
      setError((lang === 'fr' && err?.errorFr) || err?.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setMode('login');
    setPhone('98123456');
    setPassword('123456');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FFFDF9] flex flex-col justify-between">
      <header className="border-b border-stone-200 bg-white/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-black text-base">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <span className="font-black text-stone-900 text-base">{t.appName}</span>
              <span className="text-xs text-stone-500 mx-2">·</span>
              <span className="text-xs font-semibold text-stone-600">
                {lang === 'ar' ? 'بوابة الزبائن' : 'Espace Client'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onBackToStore && (
              <button
                type="button"
                onClick={onBackToStore}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-stone-700 hover:bg-stone-100 flex items-center gap-1 whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                <span>{lang === 'ar' ? 'تصفح المتاجر' : 'Parcourir'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleLang}
              className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5 text-orange-600" />
              <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h1 className="text-xl font-black text-stone-900">
              {mode === 'login'
                ? lang === 'ar'
                  ? 'تسجيل دخول الزبائن'
                  : 'Connexion Client'
                : lang === 'ar'
                ? 'إنشاء حساب زبون جديد'
                : 'Créer un compte client'}
            </h1>
            <p className="text-xs text-stone-600 mt-1">
              {lang === 'ar'
                ? 'اطلب من المطاعم، البقالة، الصيدليات والمتاجر في بئر علي بن خليفة'
                : 'Commandez auprès des restaurants, épiceries, pharmacies et boutiques de Bir Ali'}
            </p>
          </div>

          <div className="grid grid-cols-2 bg-stone-100 p-1 rounded-xl mb-5 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 rounded-lg transition ${
                mode === 'login' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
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
                mode === 'register' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              {t.registerTab}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">{t.nameLabel}</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.namePlaceholder}
                    className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
                  />
                  <UserIcon className="w-4 h-4 text-stone-400 absolute top-3 rtl:right-3 ltr:left-3" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t.phoneLabel}</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98123456"
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono dir-ltr text-left focus:outline-none focus:border-orange-500"
                />
                <Phone className="w-4 h-4 text-stone-400 absolute top-3 rtl:right-3 ltr:left-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t.passwordLabel}</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
                />
                <Lock className="w-4 h-4 text-stone-400 absolute top-3 rtl:right-3 ltr:left-3" />
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">{t.neighborhoodLabel}</label>
                  <select
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    className="w-full py-2.5 px-3 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
                  >
                    {BIR_ALI_NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">{t.addressLabel}</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder={t.addressPlaceholder}
                      className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-orange-500"
                    />
                    <MapPin className="w-4 h-4 text-stone-400 absolute top-3 rtl:right-3 ltr:left-3" />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs transition disabled:opacity-50"
            >
              {loading
                ? lang === 'ar'
                  ? 'جاري التحقق...'
                  : 'Connexion...'
                : mode === 'login'
                ? lang === 'ar'
                  ? 'دخول لحساب الزبون'
                  : 'Se connecter'
                : lang === 'ar'
                ? 'إنشاء الحساب والمتابعة'
                : 'Créer mon compte'}
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-5 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={fillDemo}
                className="w-full py-2 px-3 border border-stone-200 hover:bg-stone-50 rounded-xl text-xs font-semibold text-stone-700 transition"
              >
                {lang === 'ar'
                  ? 'تعبئة بيانات الزبون التجريبي (98123456)'
                  : 'Remplir compte client démo (98123456)'}
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="py-4 text-center text-[11px] text-stone-500 border-t border-stone-200 bg-white">
        {t.appName} · {t.locationRestricted}
      </footer>
    </div>
  );
};
