import React, { useState } from 'react';
import { ArrowRight, ArrowLeft, Star, Clock, MapPin, Phone, Store } from 'lucide-react';
import { Category, MenuItem, Restaurant } from '../types';
import { DishCard } from './DishCard';
import { useLanguage } from '../i18n/LanguageContext';

interface RestaurantDetailProps {
  restaurant: Restaurant;
  menuItems: MenuItem[];
  categories: Category[];
  onBack: () => void;
  onAddToCart: (item: MenuItem, notes?: string) => void;
  cartQuantities?: Record<string, number>;
  onUpdateQuantity?: (menuItemId: string, delta: number) => void;
}

export const RestaurantDetail: React.FC<RestaurantDetailProps> = ({
  restaurant,
  menuItems,
  categories,
  onBack,
  onAddToCart,
  cartQuantities = {},
  onUpdateQuantity,
}) => {
  const { t, lang } = useLanguage();
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const filteredItems = selectedCatId
    ? menuItems.filter((i) => i.categoryId === selectedCatId)
    : menuItems;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Back button */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700 hover:text-orange-600 hover:border-orange-200 shadow-2xs transition cursor-pointer"
      >
        {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
        <span>{t.backToRestaurants}</span>
      </button>

      {/* Store Hero Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200 overflow-hidden shadow-2xs">
        <div className="relative h-40 sm:h-56 w-full bg-stone-100">
          {!imgError && restaurant.image ? (
            <img
              src={restaurant.image}
              alt={restaurant.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-stone-800 via-stone-700 to-orange-900 flex items-center justify-center text-white/40">
              <Store className="w-12 h-12" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

          <div className="absolute bottom-3 sm:bottom-5 inset-x-4 sm:inset-x-6 text-white">
            <h1 className="text-lg sm:text-2xl font-black leading-tight">{restaurant.name}</h1>
            <p className="text-xs text-stone-200 mt-1 line-clamp-1 sm:line-clamp-2 max-w-2xl">
              {restaurant.description}
            </p>
          </div>
        </div>

        {/* Clean inline zero-pill metadata bar */}
        <div className="px-4 py-3 bg-white flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-stone-600 font-medium border-t border-stone-100">
          <span className="inline-flex items-center gap-1 font-bold text-stone-900 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            {restaurant.rating.toFixed(1)}
            <span className="text-stone-400 font-normal">({restaurant.reviewCount})</span>
          </span>
          <span className="text-stone-300" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-orange-600" />
            {restaurant.estimatedDeliveryTime}
          </span>
          <span className="text-stone-300" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            {restaurant.location}
          </span>
          <span className="text-stone-300 hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline-flex items-center gap-1 dir-ltr font-mono tabular-nums">
            <Phone className="w-3.5 h-3.5 text-orange-600" />
            +216 {restaurant.phone}
          </span>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => setSelectedCatId(null)}
          className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer ${
            selectedCatId === null
              ? 'bg-orange-600 text-white shadow-xs'
              : 'bg-white text-stone-700 hover:bg-orange-50 border border-stone-200'
          }`}
        >
          {t.allMenu(menuItems.length)}
        </button>

        {categories
          .filter((c) => menuItems.some((m) => m.categoryId === c.id))
          .map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCatId(cat.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition inline-flex items-center gap-1.5 cursor-pointer ${
                selectedCatId === cat.id
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-white text-stone-700 hover:bg-orange-50 border border-stone-200'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          ))}
      </div>

      {/* Menu Dishes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
        {filteredItems.map((dish) => (
          <DishCard
            key={dish.id}
            item={dish}
            onAddToCart={onAddToCart}
            quantityInCart={cartQuantities[dish.id] || 0}
            onUpdateQuantity={onUpdateQuantity}
          />
        ))}
      </div>
    </div>
  );
};
