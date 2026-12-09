import React, { useEffect, useState } from 'react';
import { useCDP } from '../../context/CDPContext';
import { CustomerProfile } from '../../types/cdp';
import {
  X,
  User,
  Mail,
  Fingerprint,
  Smartphone,
  CreditCard,
  ShieldCheck,
  Activity,
  Clock,
  Tag
} from 'lucide-react';

interface CustomerProfileModalProps {
  isOpen: boolean;
  profileId: string | null;
  onClose: () => void;
}

export const CustomerProfileModal: React.FC<CustomerProfileModalProps> = ({
  isOpen,
  profileId,
  onClose
}) => {
  const { profiles } = useCDP();
  const [fetchedProfile, setFetchedProfile] = useState<CustomerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const localMatch = profileId
    ? profiles.find((p) => p.id === profileId) || null
    : null;
  const profile = localMatch || fetchedProfile;

  useEffect(() => {
    if (!isOpen || !profileId || localMatch) {
      if (!isOpen) setFetchedProfile(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    fetch('/api/v1/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.profiles) return;
        const match = (data.profiles as CustomerProfile[]).find((p) => p.id === profileId) || null;
        setFetchedProfile(match);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, profileId, localMatch]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !profileId) return null;

  const getIdentityIcon = (type: string) => {
    switch (type) {
      case 'email':
        return <Mail className="w-3.5 h-3.5 text-[#1473E6]" />;
      case 'phone':
        return <Smartphone className="w-3.5 h-3.5 text-[#0284C7]" />;
      default:
        return <Fingerprint className="w-3.5 h-3.5 text-[#0A3D82]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Customer Profile Details"
    >
      <div
        className="bg-white w-full max-w-3xl rounded-2xl border border-[#93C5FD] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Close X Button */}
        <div className="bg-gradient-to-r from-[#051636] via-[#0A2B60] to-[#10428E] text-white px-6 py-4 flex items-center justify-between gap-4 border-b border-[#071E47]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-white shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-white truncate">
                  {profile?.unifiedName || 'Unified Customer Profile'}
                </h3>
                <span className="text-[11px] font-mono bg-white/15 border border-white/25 px-2 py-0.5 rounded text-sky-100">
                  {profileId}
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5 truncate">
                {profile?.primaryEmail ||
                  profile?.identities?.[0]?.value ||
                  'Real-Time Stitched Customer Record'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer profile modal"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-[#1E2229]">
          {isLoading && !profile ? (
            <div className="py-12 text-center text-xs text-[#596780]">
              Loading unified customer profile...
            </div>
          ) : !profile ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#1E2229]">Profile synced ({profileId})</p>
              <p className="text-xs text-[#596780]">
                Detailed profile attributes are updating in real time. Close and reopen in a moment if needed.
              </p>
            </div>
          ) : (
            <>
              {/* Key Profile KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-3.5">
                  <span className="text-[11px] font-semibold text-[#596780] block">Customer Tier</span>
                  <span className="text-sm font-bold text-[#1473E6] mt-1 block">
                    {profile.attributes?.customerTier || 'Bronze'}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-3.5">
                  <span className="text-[11px] font-semibold text-[#596780] block">Total Spend</span>
                  <span className="text-sm font-bold font-mono text-[#1E2229] mt-1 block">
                    ${(profile.attributes?.totalSpend ?? 0).toLocaleString()}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-3.5">
                  <span className="text-[11px] font-semibold text-[#596780] block">Purchases</span>
                  <span className="text-sm font-bold font-mono text-[#1E2229] mt-1 block">
                    {profile.attributes?.purchaseCount ?? 0}
                  </span>
                </div>
                <div className="bg-[#F8FAFC] border border-[#E1E5EA] rounded-xl p-3.5">
                  <span className="text-[11px] font-semibold text-[#596780] block">Active Cart</span>
                  <span className="text-sm font-bold font-mono text-[#0284C7] mt-1 block">
                    ${(profile.attributes?.activeCartValue ?? 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Stitched Identities + Consent */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-[#E1E5EA] rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E1E5EA] flex items-center gap-2">
                    <Fingerprint className="w-4 h-4 text-[#1473E6]" />
                    <h4 className="text-xs font-bold text-[#1E2229]">
                      Stitched Identities ({profile.identities?.length || 0})
                    </h4>
                  </div>
                  <div className="divide-y divide-[#E1E5EA] max-h-44 overflow-y-auto">
                    {(profile.identities || []).map((ident) => (
                      <div key={ident.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          {getIdentityIcon(ident.type)}
                          <span className="font-mono font-semibold text-[#1E2229] truncate">
                            {ident.value}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#EBF3FC] text-[#0D66D0] shrink-0">
                          {ident.type}
                        </span>
                      </div>
                    ))}
                    {(!profile.identities || profile.identities.length === 0) && (
                      <div className="px-4 py-3 text-xs text-[#64748B]">No identity keys recorded.</div>
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#E1E5EA] rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E1E5EA] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-bold text-[#1E2229]">Profile Attributes &amp; Consent</h4>
                  </div>
                  <div className="p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#596780]">Location</span>
                      <span className="font-semibold text-[#1E2229]">
                        {[profile.attributes?.city, profile.attributes?.country].filter(Boolean).join(', ') || 'Not specified'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#596780]">GDPR Consent</span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                          profile.consent?.gdprConsent
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {profile.consent?.gdprConsent ? 'Granted' : 'Standard'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#596780] flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" /> Predicted LTV
                      </span>
                      <span className="font-mono font-bold text-[#1473E6]">
                        ${(profile.predictions?.predictedLtv ?? 0).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#596780] flex items-center gap-1">
                        <Tag className="w-3.5 h-3.5" /> Qualified Audiences
                      </span>
                      <span className="font-mono font-bold text-[#1E2229]">
                        {profile.qualifyingAudienceIds?.length ?? 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {profile.attributes?.extensibleTraits &&
                Object.keys(profile.attributes.extensibleTraits).length > 0 && (
                  <div className="bg-white border border-[#E1E5EA] rounded-xl overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E1E5EA] flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#1E2229]">
                        Extensible Traits ({Object.keys(profile.attributes.extensibleTraits).length})
                      </h4>
                      <span className="text-[11px] text-[#596780]">Schema-flex attributes</span>
                    </div>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                      {Object.entries(profile.attributes.extensibleTraits).map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-1">
                          <span className="font-mono text-[#596780] truncate">{k}</span>
                          <span className="font-semibold text-[#1E2229] truncate">{String(v ?? '—')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Recent Real-Time Events */}
              <div className="bg-white border border-[#E1E5EA] rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E1E5EA] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#1473E6]" />
                    <h4 className="text-xs font-bold text-[#1E2229]">
                      Recent Live Events ({profile.events?.length || 0})
                    </h4>
                  </div>
                  <span className="text-[11px] text-[#596780]">Newest first</span>
                </div>

                <div className="divide-y divide-[#E1E5EA] max-h-56 overflow-y-auto">
                  {(profile.events || []).slice(0, 10).map((ev) => (
                    <div key={ev.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD] font-bold text-[11px] shrink-0">
                          {ev.eventType}
                        </span>
                        <span className="text-[#1E2229] font-medium truncate">
                          {ev.payload?.product_name || ev.payload?.storefront_app || ev.payload?.page_url || ev.channel}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-[#64748B] flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {new Date(ev.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                  {(!profile.events || profile.events.length === 0) && (
                    <div className="px-4 py-4 text-center text-xs text-[#64748B]">
                      No recent behavioral events attached yet.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#F8FAFC] border-t border-[#E1E5EA] flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
