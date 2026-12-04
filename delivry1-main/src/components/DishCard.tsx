import React, { useState } from 'react';
import { Plus, Minus, Clock, Check, MessageSquare, UtensilsCrossed } from 'lucide-react';
import { MenuItem } from '../types';
import { useLanguage } from '../i18n/LanguageContext';

interface DishCardProps {
  item: MenuItem;
  onAddToCart: (item: MenuItem, notes?: string) => void;
  quantityInCart?: number;
  onUpdateQuantity?: (menuItemId: string, delta: number) => void;
}

export const DishCard: React.FC<DishCardProps> = ({
  item,
  onAddToCart,
  quantityInCart = 0,
  onUpdateQuantity,
}) => {
  const { t } = useLanguage();
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [notes, setNotes] = useState('');
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [imgError, setImgError] = useState(false);

  const handleQuickAdd = () => {
    onAddToCart(item, notes || undefined);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 900);
    setShowNotesModal(false);
    setNotes('');
  };

  return (
    <>
      <article className="bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 hover:border-orange-200 shadow-2xs hover:shadow-md transition-[box-shadow,border-color,transform] duration-200 overflow-hidden flex flex-row sm:flex-col group min-w-0">
        {/* Dish Thumbnail: Compact horizontal square on mobile, crisp 4:3 header on tablet/desktop */}
        <div className="relative w-28 min-h-[116px] sm:w-full sm:min-h-0 sm:aspect-4/3 shrink-0 bg-stone-100 overflow-hidden">
          {!imgError && item.image ? (
            <img
              src={item.image}
              alt={item.name}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-orange-100 via-amber-50 to-stone-100 flex items-center justify-center text-orange-500">
              <UtensilsCrossed className="w-7 h-7 opacity-80" />
            </div>
          )}

          {/* Single subtle desktop highlight tag (max 1, no pill clusters) */}
          {(item.isOffer || item.isPopular) && (
            <div className="hidden sm:block absolute top-2.5 rtl:right-2.5 ltr:left-2.5 bg-stone-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md">
              {item.isOffer ? t.offerBadge : t.popularBadge}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4 flex-1 min-w-0 flex flex-col justify-between gap-2">
          <div className="min-w-0">
            {/* Inline zero-pill metadata */}
            <div className="text-[11px] font-bold text-stone-500 flex items-center gap-1.5 truncate">
              <span className="text-orange-600 truncate">{item.restaurantName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 shrink-0 tabular-nums">
                <Clock className="w-3 h-3 text-stone-400" />
                {item.preparationTimeMinutes} {t.minutes}
              </span>
              {(item.isOffer || item.isPopular) && (
                <>
                  <span className="sm:hidden" aria-hidden="true">·</span>
                  <span className="sm:hidden text-amber-700 shrink-0">
                    {item.isOffer ? t.offerBadge : t.popularBadge}
                  </span>
                </>
              )}
            </div>

            <h3 className="text-sm sm:text-[15px] font-extrabold text-stone-900 line-clamp-1 mt-0.5">
              {item.name}
            </h3>
            <p className="text-xs text-stone-600 mt-0.5 line-clamp-1 sm:line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          </div>

          <div className="pt-2 sm:pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="text-sm sm:text-base font-black text-stone-900">
                  {item.price.toFixed(3)}
                </span>
                <span className="text-[11px] font-bold text-orange-600">{t.currency}</span>
              </div>
              {item.discountPrice && (
                <div className="text-[11px] text-stone-400 line-through tabular-nums">
                  {item.discountPrice.toFixed(3)} {t.currency}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowNotesModal(true)}
                title={t.addNotesTooltip}
                aria-label={t.addNotesTooltip}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-stone-500 hover:text-orange-600 hover:bg-orange-50 rounded-xl border border-stone-200/70 sm:border-transparent transition cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              {quantityInCart > 0 && onUpdateQuantity ? (
                <div className="flex items-center bg-orange-50 border border-orange-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, -1)}
                    aria-label="-1"
                    className="min-w-[38px] min-h-[40px] flex items-center justify-center text-orange-700 hover:bg-orange-100 active:scale-95 transition cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="min-w-6 text-center text-xs font-black text-stone-900 tabular-nums">
                    {quantityInCart}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.id, 1)}
                    aria-label="+1"
                    className="min-w-[38px] min-h-[40px] flex items-center justify-center text-orange-700 hover:bg-orange-100 active:scale-95 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  disabled={!item.isAvailable}
                  className={`min-h-[40px] px-3 sm:px-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition active:scale-[0.97] cursor-pointer ${
                    addedAnimation
                      ? 'bg-emerald-600 text-white'
                      : item.isAvailable
                      ? 'bg-orange-600 hover:bg-orange-700 text-white shadow-xs shadow-orange-600/20'
                      : 'bg-stone-200 text-stone-600 cursor-not-allowed'
                  }`}
                >
                  {addedAnimation ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{t.addedToCart}</span>
                    </>
                  ) : item.isAvailable ? (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.addToCart}</span>
                    </>
                  ) : (
                    <span>{t.outOfStock}</span>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </article>

      {/* Note Customization Modal (Bottom-sheet style on mobile, centered on desktop) */}
      {showNotesModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-stone-900/60 backdrop-blur-xs"
          onClick={() => setShowNotesModal(false)}
        >
          <div
            className="bg-white rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 w-full sm:max-w-sm shadow-2xl border border-stone-200 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3 sm:hidden" />
            <h4 className="text-base font-black text-stone-900 mb-1">{t.customizeDishTitle(item.name)}</h4>
            <p className="text-xs text-stone-600 mb-4">{t.customizeDishDesc}</p>

            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.customizeDishPlaceholder}
              className="w-full p-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 focus:outline-none mb-4"
            />

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowNotesModal(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-stone-200 text-stone-700 text-xs font-bold hover:bg-stone-50 cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={handleQuickAdd}
                className="flex-1 min-h-[44px] bg-orange-600 hover:bg-orange-700 text-white text-xs font-black rounded-xl shadow-md shadow-orange-600/20 cursor-pointer"
              >
                {t.confirmAndAdd}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
