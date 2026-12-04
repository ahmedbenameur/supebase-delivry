import React from 'react';
import { Navigation, MapPin, Store, Phone, Clock } from 'lucide-react';
import { Order, Restaurant } from '../../types';
import {
  NEIGHBORHOOD_COORDS,
  resolveNeighborhoodCoord,
  estimateDistanceKm,
} from '../../data/neighborhoods';
import { useLanguage } from '../../i18n/LanguageContext';

interface DeliveryRouteMapProps {
  selectedOrder: Order | null;
  restaurants: Restaurant[];
  courierNeighborhood: string;
}

export const DeliveryRouteMap: React.FC<DeliveryRouteMapProps> = ({
  selectedOrder,
  restaurants,
  courierNeighborhood,
}) => {
  const { lang, t } = useLanguage();

  const courierCoord = resolveNeighborhoodCoord(courierNeighborhood);
  const store = selectedOrder ? restaurants.find((r) => r.id === selectedOrder.restaurantId) : null;
  const storeCoord = resolveNeighborhoodCoord(store?.neighborhood || 'وسط المدينة');
  const customerCoord = resolveNeighborhoodCoord(selectedOrder?.deliveryNeighborhood || 'حي النور');

  const leg1Km = estimateDistanceKm(courierCoord, storeCoord);
  const leg2Km = estimateDistanceKm(storeCoord, customerCoord);
  const totalKm = parseFloat((leg1Km + leg2Km).toFixed(1));
  const estMins = Math.max(4, Math.round(totalKm * 3.5));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <Navigation className="w-4 h-4 text-teal-600" />
            <span>
              {lang === 'ar'
                ? 'خريطة المسار والتوجيه — بئر علي بن خليفة'
                : 'Carte & Itinéraire — Bir Ali Ben Khalifa'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {selectedOrder
              ? `${selectedOrder.orderNumber} · ${selectedOrder.restaurantName} -> ${selectedOrder.deliveryNeighborhood}`
              : lang === 'ar'
              ? 'اختر توصيلة لعرض مسار الاستلام والتسليم'
              : 'Sélectionnez une livraison pour afficher le trajet'}
          </p>
        </div>

        {selectedOrder && (
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
            <div>
              <span className="text-slate-500">{lang === 'ar' ? 'المسافة: ' : 'Distance : '}</span>
              <strong className="text-slate-900">{totalKm} km</strong>
            </div>
            <div>
              <span className="text-slate-500">{lang === 'ar' ? 'الوقت المقدر: ' : 'ETA : '}</span>
              <strong className="text-teal-700">{estMins} min</strong>
            </div>
          </div>
        )}
      </div>

      {/* Interactive SVG Spatial Grid Map of Bir Ali Ben Khalifa */}
      <div className="bg-slate-950 p-3 relative">
        <svg viewBox="0 0 600 360" className="w-full h-72 sm:h-80 rounded-xl bg-slate-900 border border-slate-800">
          {/* Grid lines */}
          <g stroke="#1e293b" strokeWidth="1">
            {[60, 120, 180, 240, 300].map((y) => (
              <line key={`h-${y}`} x1="0" y1={y} x2="600" y2={y} />
            ))}
            {[100, 200, 300, 400, 500].map((x) => (
              <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="360" />
            ))}
          </g>

          {/* Main Regional Roads */}
          <path d="M 40 175 L 560 175" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          <path d="M 300 30 L 300 330" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 300 175 L 520 90" stroke="#334155" strokeWidth="2.5" strokeDasharray="6 4" />
          <path d="M 300 175 L 110 295" stroke="#334155" strokeWidth="2.5" strokeDasharray="6 4" />

          {/* All Bir Ali Neighborhood Nodes */}
          {NEIGHBORHOOD_COORDS.map((node) => (
            <g key={node.key}>
              <circle cx={node.x} cy={node.y} r="4" fill="#475569" />
              <text
                x={node.x}
                y={node.y + 14}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9"
                fontWeight="600"
              >
                {lang === 'ar' ? node.labelAr : node.labelFr}
              </text>
            </g>
          ))}

          {/* Active Route Overlay */}
          {selectedOrder && (
            <>
              {/* Leg 1: Courier -> Store */}
              <line
                x1={courierCoord.x}
                y1={courierCoord.y}
                x2={storeCoord.x}
                y2={storeCoord.y}
                stroke="#f59e0b"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
              {/* Leg 2: Store -> Customer */}
              <line
                x1={storeCoord.x}
                y1={storeCoord.y}
                x2={customerCoord.x}
                y2={customerCoord.y}
                stroke="#14b8a6"
                strokeWidth="3.5"
              />

              {/* Courier Marker */}
              <g>
                <circle cx={courierCoord.x} cy={courierCoord.y} r="9" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
                <text x={courierCoord.x} y={courierCoord.y - 13} textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="bold">
                  {lang === 'ar' ? 'موقعك' : 'Vous'}
                </text>
              </g>

              {/* Store Pickup Marker */}
              <g>
                <circle cx={storeCoord.x} cy={storeCoord.y} r="10" fill="#d97706" stroke="#ffffff" strokeWidth="2" />
                <text x={storeCoord.x} y={storeCoord.y - 14} textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="bold">
                  {lang === 'ar' ? 'الاستلام' : 'Retrait'}
                </text>
              </g>

              {/* Customer Destination Marker */}
              <g>
                <circle cx={customerCoord.x} cy={customerCoord.y} r="11" fill="#0d9488" stroke="#ffffff" strokeWidth="2.5" />
                <text x={customerCoord.x} y={customerCoord.y - 15} textAnchor="middle" fill="#5eead4" fontSize="10" fontWeight="bold">
                  {lang === 'ar' ? 'الزبون' : 'Client'}
                </text>
              </g>
            </>
          )}
        </svg>
      </div>

      {selectedOrder && (
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 border-t border-slate-200 text-xs">
          <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between font-bold text-amber-700">
              <span className="flex items-center gap-1.5">
                <Store className="w-4 h-4" />
                {lang === 'ar' ? '1. نقطة الاستلام (المتجر)' : '1. Point de retrait'}
              </span>
              <span className="font-mono">{leg1Km} km</span>
            </div>
            <div className="font-bold text-slate-900">{selectedOrder.restaurantName}</div>
            <div className="text-slate-600">{store?.location || storeCoord.labelAr}</div>
            {store?.phone && (
              <a
                href={`tel:${store.phone}`}
                className="inline-flex items-center gap-1.5 text-teal-700 font-bold pt-1"
              >
                <Phone className="w-3.5 h-3.5" />
                <span className="font-mono dir-ltr">{store.phone}</span>
              </a>
            )}
          </div>

          <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-1.5">
            <div className="flex items-center justify-between font-bold text-teal-700">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" />
                {lang === 'ar' ? '2. وجهة التسليم (الزبون)' : '2. Destination client'}
              </span>
              <span className="font-mono flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {leg2Km} km
              </span>
            </div>
            <div className="font-bold text-slate-900">{selectedOrder.customerName}</div>
            <div className="text-slate-600">
              {selectedOrder.deliveryNeighborhood} — {selectedOrder.deliveryAddress}
            </div>
            <a
              href={`tel:${selectedOrder.customerPhone}`}
              className="inline-flex items-center gap-1.5 text-teal-700 font-bold pt-1"
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="font-mono dir-ltr">{selectedOrder.customerPhone}</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
