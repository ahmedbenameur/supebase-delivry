import React, { useState } from 'react';
import { Phone, Lock, ShieldCheck, AlertCircle, Languages } from 'lucide-react';
import { api } from '../../api';
import { User } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface AdminLoginPageProps {
  onSuccess: (user: User) => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onSuccess }) => {
  const { lang, toggleLang, t } = useLanguage();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({ phone, password, portal: 'admin' });
      onSuccess(res.user);
    } catch (err: any) {
      setError((lang === 'fr' && err?.errorFr) || err?.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const fillAdmin = () => {
    setPhone('99000111');
    setPassword('admin123');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col justify-between">
      <header className="border-b border-slate-800 bg-slate-900/90">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-white text-sm">
                {lang === 'ar' ? 'مركز إدارة منصة كولني' : 'Koulni Control Tower · Administration'}
              </div>
              <div className="text-[11px] text-slate-400">
                {lang === 'ar' ? 'وصول إداري مؤمّن' : 'Accès administratif sécurisé'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-bold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-blue-400" />
            <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8">
          <h1 className="text-xl font-black text-white mb-1">
            {lang === 'ar' ? 'تسجيل دخول الإدارة العامة' : 'Connexion Administrateur'}
          </h1>
          <p className="text-xs text-slate-400 mb-6">
            {lang === 'ar'
              ? 'اعتماد الطلبات، إدارة الأسطول والمتاجر والزبائن، العمولات وإعدادات المنصة'
              : 'Approbation des commandes, gestion flotte, commerces, finances et paramètres'}
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-300 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">{t.phoneLabel}</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="99000111"
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono dir-ltr text-left text-white focus:outline-none focus:border-blue-500"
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
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                />
                <Lock className="w-4 h-4 text-slate-500 absolute top-3 rtl:right-3 ltr:left-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition disabled:opacity-50"
            >
              {loading
                ? lang === 'ar'
                  ? 'جاري المصادقة...'
                  : 'Authentification...'
                : lang === 'ar'
                ? 'دخول لوحة الإدارة'
                : 'Accéder à la console Admin'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={fillAdmin}
              className="w-full py-2 px-3 bg-slate-950 border border-slate-800 hover:border-blue-600 rounded-lg text-[11px] font-semibold text-slate-300 transition"
            >
              {lang === 'ar' ? 'تعبئة حساب الإدارة التجريبي (99000111)' : 'Remplir compte Admin démo (99000111)'}
            </button>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-[11px] text-slate-500 border-t border-slate-800">
        Koulni Control Tower · {t.citySfax}
      </footer>
    </div>
  );
};
