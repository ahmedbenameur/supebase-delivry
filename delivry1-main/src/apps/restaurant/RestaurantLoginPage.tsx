import React, { useState } from 'react';
import { Phone, Lock, ChefHat, AlertCircle, Languages, Store } from 'lucide-react';
import { api } from '../../api';
import { User } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface RestaurantLoginPageProps {
  onSuccess: (user: User) => void;
}

export const RestaurantLoginPage: React.FC<RestaurantLoginPageProps> = ({ onSuccess }) => {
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
      const res = await api.login({ phone, password, portal: 'restaurant' });
      onSuccess(res.user);
    } catch (err: any) {
      setError((lang === 'fr' && err?.errorFr) || err?.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const fillPartner = (num: string) => {
    setPhone(num);
    setPassword('123456');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 flex flex-col justify-between">
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="font-black text-stone-900 text-sm">
                {lang === 'ar' ? 'كولني للشركاء · إدارة المطاعم والمتاجر' : 'Koulni Partenaires · Espace Restaurant'}
              </div>
              <div className="text-[11px] text-stone-500">
                {lang === 'ar' ? 'بئر علي بن خليفة، صفاقس' : 'Bir Ali Ben Khalifa, Sfax'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 text-amber-600" />
            <span>{lang === 'ar' ? 'FR' : 'عربي'}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2 text-amber-700 text-xs font-bold mb-2">
            <Store className="w-4 h-4" />
            <span>{lang === 'ar' ? 'بوابة الشركاء التجارية' : 'Portail Partenaires Commerciaux'}</span>
          </div>
          <h1 className="text-xl font-black text-stone-900 mb-1">
            {lang === 'ar' ? 'دخول حساب المطعم / المتجر' : 'Connexion Espace Restaurant'}
          </h1>
          <p className="text-xs text-stone-600 mb-6">
            {lang === 'ar'
              ? 'إدارة الطلبات المعتمدة من الإدارة، المنيو، ساعات العمل وإحصائيات المبيعات الخاصة بمتجرك فقط.'
              : 'Gérez vos commandes approuvées, votre menu, vos horaires et vos statistiques.'}
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t.phoneLabel}</label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="20111222"
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-stone-50 border border-stone-200 rounded-xl text-xs font-mono dir-ltr text-left focus:outline-none focus:border-amber-600"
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
                  className="w-full py-2.5 px-3 rtl:pr-9 ltr:pl-9 bg-stone-50 border border-stone-200 rounded-xl text-xs focus:outline-none focus:border-amber-600"
                />
                <Lock className="w-4 h-4 text-stone-400 absolute top-3 rtl:right-3 ltr:left-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-stone-900 hover:bg-stone-800 text-white font-bold rounded-xl text-xs transition disabled:opacity-50"
            >
              {loading
                ? lang === 'ar'
                  ? 'جاري التحقق...'
                  : 'Connexion...'
                : lang === 'ar'
                ? 'دخول لوحة إدارة المطعم'
                : 'Accéder à mon restaurant'}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-stone-100 space-y-2">
            <div className="text-[11px] font-semibold text-stone-500">
              {lang === 'ar' ? 'حسابات شركاء تجريبية:' : 'Comptes partenaires démo :'}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillPartner('20111222')}
                className="py-2 px-2.5 border border-stone-200 hover:bg-stone-50 rounded-lg text-[11px] font-semibold text-stone-700 transition"
              >
                {lang === 'ar' ? 'فاست فود بن خليفة' : 'Fast Food (20111222)'}
              </button>
              <button
                type="button"
                onClick={() => fillPartner('22333444')}
                className="py-2 px-2.5 border border-stone-200 hover:bg-stone-50 rounded-lg text-[11px] font-semibold text-stone-700 transition"
              >
                {lang === 'ar' ? 'بيتزيريا النور' : 'Pizzeria (22333444)'}
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-[11px] text-stone-500 border-t border-stone-200 bg-white">
        Koulni Partenaires · {t.citySfax}
      </footer>
    </div>
  );
};
