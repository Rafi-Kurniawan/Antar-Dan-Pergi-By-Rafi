import React, { useEffect } from 'react';
import { Clock, History, MapPin, ShoppingBasket, Store, User } from 'lucide-react';
import { useAppStore, type BuyerScreen } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { BuyerProfileView } from './BuyerProfileView';
import { CartView } from './CartView';
import { CheckoutView } from './CheckoutView';
import { OrderHistoryView } from './OrderHistoryView';
import { OrderTrackView } from './OrderTrackView';
import { SlotAndLocationView } from './SlotAndLocationView';
import { StallCatalogView } from './StallCatalogView';

export const BuyerApp: React.FC = () => {
  const buyerScreen = useAppStore((s) => s.buyerScreen);
  const setBuyerScreen = useAppStore((s) => s.setBuyerScreen);
  const updateDraft = useAppStore((s) => s.updateDraft);
  const cartCount = useAppStore((s) => s.cart.reduce((sum, c) => sum + c.qty, 0));

  const buyerProfile = useAuthStore((s) => s.buyerProfile);
  const authRole = useAuthStore((s) => s.role);

  // Auto-fill checkout draft whenever buyer logs in or saves their profile
  useEffect(() => {
    if (authRole !== 'pembeli' || !buyerProfile) return;
    updateDraft({
      pembeliNama: buyerProfile.nama || 'Pembeli',
      pembeliHp: buyerProfile.noHp || '',
      alamatCatatan: buyerProfile.alamat || '',
      ...(buyerProfile.lokasi ? { lokasi: buyerProfile.lokasi } : {}),
      titikSerahId: buyerProfile.titikSerahId,
    });
  }, [authRole, buyerProfile, updateDraft]);

  const tabs: { id: BuyerScreen; label: string; icon: React.ReactNode; badge?: number; dot?: boolean }[] = [
    { id: 'lapak', label: 'Lapak', icon: <Store className="w-4 h-4" /> },
    {
      id: 'keranjang',
      label: 'Keranjang',
      icon: <ShoppingBasket className="w-4 h-4" />,
      badge: cartCount,
    },
    { id: 'slot', label: 'Mode & Peta', icon: <MapPin className="w-4 h-4" /> },
    { id: 'lacak', label: 'Lacak Live', icon: <Clock className="w-4 h-4" /> },
    { id: 'riwayat', label: 'Riwayat', icon: <History className="w-4 h-4" /> },
    {
      id: 'profil',
      label: authRole === 'pembeli' && buyerProfile?.nama ? buyerProfile.nama.split(' ').slice(0, 2).join(' ') : 'Profil & Alamat',
      icon: <User className="w-4 h-4" />,
      dot: authRole === 'pembeli',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Buyer Navigation Pills */}
      <nav
        aria-label="Navigasi pembeli"
        className="no-print flex items-center gap-2 overflow-x-auto pb-1"
      >
        {tabs.map((tab) => {
          const active =
            buyerScreen === tab.id || (buyerScreen === 'checkout' && tab.id === 'slot');
          return (
            <button
              key={tab.id}
              onClick={() => setBuyerScreen(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full font-bold text-sm transition-all ${
                active
                  ? 'bg-tanah text-white shadow-sm'
                  : 'bg-white text-tanah border border-daun/15 hover:bg-daun-muda/50'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.dot && (
                <span className="w-2 h-2 rounded-full bg-daun shrink-0" aria-label="Sudah login" />
              )}
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-cabai text-white text-xs font-extrabold flex items-center justify-center">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {buyerScreen === 'lapak' && <StallCatalogView />}
      {buyerScreen === 'keranjang' && <CartView />}
      {buyerScreen === 'slot' && <SlotAndLocationView />}
      {buyerScreen === 'checkout' && <CheckoutView />}
      {buyerScreen === 'lacak' && <OrderTrackView />}
      {buyerScreen === 'riwayat' && <OrderHistoryView />}
      {buyerScreen === 'profil' && <BuyerProfileView />}
    </div>
  );
};
