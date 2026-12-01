import React from 'react';

interface BrandIconProps {
  name: string;
  className?: string;
}

const WHITE_CARD_CLASS =
  'rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center p-1.5 shadow-2xs shrink-0 overflow-hidden';

const SvgBadge: React.FC<{
  src: string;
  alt: string;
  className: string;
  variant?: 'card' | 'full' | 'dark';
}> = ({ src, alt, className, variant = 'card' }) => {
  if (variant === 'full') {
    return (
      <div className={`${className} rounded-lg overflow-hidden shadow-2xs shrink-0 flex items-center justify-center bg-white`}>
        <img src={src} alt={alt} className="w-full h-full object-cover" loading="lazy" />
      </div>
    );
  }

  if (variant === 'dark') {
    return (
      <div className={`${className} rounded-lg bg-[#1C1B1A] flex items-center justify-center p-1.5 shadow-2xs shrink-0 overflow-hidden`}>
        <img src={src} alt={alt} className="w-full h-full object-contain" loading="lazy" />
      </div>
    );
  }

  return (
    <div className={`${className} ${WHITE_CARD_CLASS}`}>
      <img src={src} alt={alt} className="w-full h-full object-contain" loading="lazy" />
    </div>
  );
};

export const BrandIcon: React.FC<BrandIconProps> = ({ name, className = 'w-8 h-8' }) => {
  switch (name) {
    case 'xpr':
    case 'xpr_analytics':
    case 'xpr_audience':
    case 'xpr_campaign':
    case 'xpr_data':
    case 'xpr_web_sdk':
      return (
        <div className={`${className} rounded-lg bg-gradient-to-br from-[#1473E6] to-[#084A9E] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" fill="white" />
            <circle cx="12" cy="4" r="1.5" fill="#90CAF9" />
            <circle cx="4.8" cy="16.5" r="1.5" fill="#90CAF9" />
            <circle cx="19.2" cy="16.5" r="1.5" fill="#90CAF9" />
            <path d="M12 7V9M6.8 15L9.6 13.4M17.2 15L14.4 13.4" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'advertising_cloud':
      return <SvgBadge src="/assets/brand-icons/adobe.svg" alt="Adobe Advertising Cloud" className={className} />;

    case 'awin':
    case 'awin_mastertag':
    case 'awin_conversion':
      return <SvgBadge src="/assets/brand-icons/awin.svg" alt="Awin" className={className} />;

    case 'bing':
    case 'bing_ads':
      return <SvgBadge src="/assets/brand-icons/bing.svg" alt="Microsoft Bing Ads" className={className} />;

    case 'branch':
      return <SvgBadge src="/assets/brand-icons/branch.svg" alt="Branch" className={className} />;

    case 'doubleclick':
      return <SvgBadge src="/assets/brand-icons/doubleclick.svg" alt="DoubleClick Floodlight" className={className} />;

    case 'flashtalking':
      return (
        <div className={`${className} rounded-lg bg-[#1D252D] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <path d="M6.2 11.4c0-2.7 1.7-4.5 4.2-5l.5 1.8c-1.3.4-2 1.2-2.1 2.4h1.9v5H6.2v-4.2zm7.4 0c0-2.7 1.7-4.5 4.2-5l.5 1.8c-1.3.4-2 1.2-2.1 2.4h1.9v5h-4.5v-4.2z" fill="#FF6B00" />
          </svg>
        </div>
      );

    case 'facebook':
    case 'facebook_pixel':
    case 'facebook_insights':
      return <SvgBadge src="/assets/brand-icons/facebook.svg" alt="Facebook" className={className} />;

    case 'meta':
    case 'meta_ads':
      return <SvgBadge src="/assets/brand-icons/meta.svg" alt="Meta" className={className} />;

    case 'google':
      return <SvgBadge src="/assets/brand-icons/google.svg" alt="Google" className={className} />;

    case 'google_ads':
      return <SvgBadge src="/assets/brand-icons/google-ads.svg" alt="Google Ads" className={className} />;

    case 'linkedin':
    case 'linkedin_ads':
      return <SvgBadge src="/assets/brand-icons/linkedin.svg" alt="LinkedIn" className={className} variant="full" />;

    case 'pinterest':
    case 'pinterest_ads':
      return <SvgBadge src="/assets/brand-icons/pinterest.svg" alt="Pinterest" className={className} />;

    case 'marketo':
      return <SvgBadge src="/assets/brand-icons/marketo.svg" alt="Marketo" className={className} />;

    case 'customer_attributes':
      return (
        <div className={`${className} rounded-lg bg-[#0369A1] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </div>
      );

    case 'aws':
    case 'amazon_s3':
    case 'amazon_dsp':
      return <SvgBadge src="/assets/brand-icons/aws.svg" alt="AWS" className={className} />;

    case 'snowflake':
      return <SvgBadge src="/assets/brand-icons/snowflake.svg" alt="Snowflake" className={className} />;

    case 'salesforce':
      return <SvgBadge src="/assets/brand-icons/salesforce.svg" alt="Salesforce" className={className} />;

    case 'shopify':
      return <SvgBadge src="/assets/brand-icons/shopify.svg" alt="Shopify" className={className} />;

    case 'stripe':
      return <SvgBadge src="/assets/brand-icons/stripe.svg" alt="Stripe" className={className} variant="full" />;

    case 'tiktok':
      return <SvgBadge src="/assets/brand-icons/tiktok.svg" alt="TikTok" className={className} />;

    case 'braze':
      return <SvgBadge src="/assets/brand-icons/braze.svg" alt="Braze" className={className} />;

    case 'klaviyo':
      return <SvgBadge src="/assets/brand-icons/klaviyo.svg" alt="Klaviyo" className={className} variant="dark" />;

    case 'flipkart':
      return <SvgBadge src="/assets/brand-icons/flipkart.svg" alt="Flipkart" className={className} />;

    case 'amazon_in':
      return <SvgBadge src="/assets/brand-icons/amazon.svg" alt="Amazon" className={className} />;

    case 'myntra':
      return <SvgBadge src="/assets/brand-icons/myntra.svg" alt="Myntra" className={className} />;

    case 'nykaa':
      return <SvgBadge src="/assets/brand-icons/nykaa.svg" alt="Nykaa" className={className} />;

    case 'swiggy_instamart':
      return <SvgBadge src="/assets/brand-icons/swiggy.svg" alt="Swiggy Instamart" className={className} />;

    case 'tata_neu':
      return <SvgBadge src="/assets/brand-icons/tata-neu.svg" alt="Tata Neu" className={className} />;

    case 'brand_pact':
      return (
        <div className={`${className} rounded-lg bg-gradient-to-br from-[#0F58B8] to-[#0A3D82] flex items-center justify-center text-white shadow-2xs shrink-0 font-bold text-xs`}>
          <span>IN</span>
        </div>
      );

    default:
      return (
        <div className={`${className} rounded-lg bg-[#1473E6] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          </svg>
        </div>
      );
  }
};
