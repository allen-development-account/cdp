import React from 'react';

interface BrandIconProps {
  name: string;
  className?: string;
}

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
      return (
        <div className={`${className} rounded-lg bg-[#FA0F00] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M13.97 4H20v16L13.97 4zM10.03 4H4v16L10.03 4zM12 9.88l3.73 10.12h-2.46l-1.08-3.04H9.57L12 9.88z" />
          </svg>
        </div>
      );

    case 'awin':
    case 'awin_mastertag':
    case 'awin_conversion':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <path d="M12.2 3.2C8.4 7.1 5.5 10.7 5.5 14.5a6.5 6.5 0 0 0 13 0c0-3.8-2.9-7.4-6.3-11.3z" fill="#004C6D" />
            <path d="M12.2 3.2C10.2 6.8 8.3 10.2 8.3 13.7a4.6 4.6 0 0 0 8.5 2.4c.5-.8.7-1.7.7-2.6 0-3.4-2.3-6.8-5.3-10.3z" fill="#00A9E0" />
            <path d="M7.2 14.9c1.2 2.4 3.7 3.7 6.4 3.4 2.1-.2 3.8-1.4 4.6-3.1-.4 3.1-3 5.5-6.2 5.5-2.9 0-5.3-2-6-4.7l1.2-1.1z" fill="#F36F21" />
          </svg>
        </div>
      );

    case 'bing':
    case 'bing_ads':
      return (
        <div className={`${className} rounded-lg bg-[#008373] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M5.5 3.5l3.6 1.25v11.6l5.2-3-2.55-1.2-1.6-3.95 8.35 2.9v4.25L9.1 20.5l-3.6-2V3.5z" />
          </svg>
        </div>
      );

    case 'branch':
      return (
        <div className={`${className} rounded-lg bg-[#0075C9] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <circle cx="7" cy="17.5" r="2.2" fill="white" />
            <circle cx="7.5" cy="6.5" r="2.2" fill="#7DD3FC" />
            <circle cx="17.5" cy="8.5" r="2.5" fill="white" />
            <path d="M7 15.3V8.7M7.3 14.8c1.5-3.4 4.5-5.6 7.8-6.1" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'doubleclick':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <circle cx="9.2" cy="12" r="5.2" fill="#34A853" />
            <circle cx="14.8" cy="12" r="5.2" fill="#4285F4" fillOpacity="0.9" />
            <path d="M12 7.6a5.2 5.2 0 0 1 0 8.8 5.2 5.2 0 0 1 0-8.8z" fill="#188038" />
          </svg>
        </div>
      );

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
      return (
        <div className={`${className} rounded-lg bg-[#1877F2] flex items-end justify-center text-white shadow-2xs shrink-0 overflow-hidden`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
            <path d="M15.6 24v-8.8h2.95l.44-3.43H15.6V9.58c0-.99.28-1.67 1.7-1.67h1.82V4.84c-.31-.04-1.4-.14-2.66-.14-2.63 0-4.43 1.6-4.43 4.55v2.54H9.05v3.43h2.98V24h3.57z" />
          </svg>
        </div>
      );

    case 'meta':
    case 'meta_ads':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <defs>
              <linearGradient id="meta-infinity-grad" x1="2" y1="12" x2="22" y2="12" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0081FB" />
                <stop offset="50%" stopColor="#0064E0" />
                <stop offset="100%" stopColor="#0082FB" />
              </linearGradient>
            </defs>
            <path
              d="M7.3 7.2c-2.6 0-4.5 2.4-4.5 5.4 0 2.6 1.5 4.2 3.5 4.2 1.8 0 3.1-1.3 4.8-4.1l.9-1.5c1.7-2.8 3-4 4.7-4 2.2 0 4.5 2.1 4.5 5.4 0 2.7-1.5 4.2-3.5 4.2-1.8 0-3-1.2-4.6-3.9l-.5-.8"
              stroke="url(#meta-infinity-grad)"
              strokeWidth="2.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M16.7 7.2c-1.7 0-3 1.2-4.7 4l-.9 1.5c-1.7 2.8-3 4.1-4.8 4.1"
              stroke="#0064E0"
              strokeWidth="2.35"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'google':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
          </svg>
        </div>
      );

    case 'google_ads':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <path d="M4.2 16.9L10.3 6.3a2.1 2.1 0 1 1 3.6 2.1L7.8 19a2.1 2.1 0 0 1-3.6-2.1z" fill="#FBBC04" />
            <path d="M19.8 16.9L13.7 6.3a2.1 2.1 0 1 0-3.6 2.1l6.1 10.6a2.1 2.1 0 0 0 3.6-2.1z" fill="#4285F4" />
            <circle cx="6" cy="18" r="2.2" fill="#34A853" />
          </svg>
        </div>
      );

    case 'linkedin':
    case 'linkedin_ads':
      return (
        <div className={`${className} rounded-lg bg-[#0A66C2] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M6.94 8.56a1.69 1.69 0 1 1 0-3.38 1.69 1.69 0 0 1 0 3.38zM5.5 18.5h2.88V9.9H5.5v8.6zm4.66-8.6h2.76v1.18h.04c.38-.73 1.32-1.5 2.72-1.5 2.91 0 3.45 1.91 3.45 4.4v4.52h-2.88v-4.01c0-.96-.02-2.19-1.33-2.19-1.34 0-1.54 1.04-1.54 2.12v4.08h-2.88V9.9h-.34z" />
          </svg>
        </div>
      );

    case 'pinterest':
    case 'pinterest_ads':
      return (
        <div className={`${className} rounded-lg bg-[#E60023] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.237 2.636 7.855 6.356 9.312-.088-.791-.167-2.005.035-2.868.182-.78 1.172-4.97 1.172-4.97s-.299-.6-.299-1.486c0-1.39.806-2.428 1.81-2.428.852 0 1.264.64 1.264 1.408 0 .858-.546 2.14-.828 3.33-.236.995.5 1.807 1.48 1.807 1.778 0 3.144-1.874 3.144-4.58 0-2.393-1.72-4.068-4.176-4.068-2.845 0-4.516 2.135-4.516 4.34 0 .859.331 1.781.745 2.281a.3.3 0 0 1 .069.288l-.278 1.133c-.044.183-.145.223-.335.134-1.249-.581-2.03-2.407-2.03-3.874 0-3.154 2.292-6.052 6.608-6.052 3.469 0 6.165 2.473 6.165 5.776 0 3.447-2.173 6.22-5.19 6.22-1.013 0-1.965-.525-2.291-1.148l-.623 2.378c-.226.869-.835 1.958-1.244 2.621.937.29 1.931.446 2.962.446 5.531 0 10.017-4.486 10.017-10.017S17.548 2 12.017 2z" />
          </svg>
        </div>
      );

    case 'marketo':
      return (
        <div className={`${className} rounded-lg bg-[#5C4C9F] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <path d="M15.8 3.2L20 5.4v13.2l-4.2 2.2V3.2z" fill="#FFFFFF" />
            <path d="M10.2 6.4L14 8.3v9.8l-3.8 1.9V6.4z" fill="#DDD6FE" />
            <path d="M4.6 9.8L8.2 11.4v6.4l-3.6 1.6V9.8z" fill="#C4B5FD" />
          </svg>
        </div>
      );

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
      return (
        <div className={`${className} rounded-lg bg-[#232F3E] flex flex-col items-center justify-center text-white shadow-2xs shrink-0 px-1`}>
          <span className="font-extrabold text-[10px] leading-none tracking-tight">AWS</span>
          <svg viewBox="0 0 24 8" className="w-5 h-2 mt-0.5" fill="none">
            <path d="M3 2c5.2 3.8 11.8 3.8 17 0" stroke="#FF9900" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M18.2 1.4L21 2l-.8 2.7" stroke="#FF9900" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );

    case 'snowflake':
      return (
        <div className={`${className} rounded-lg bg-[#29B5E8] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M4.93 19.07l14.14-14.14" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'salesforce':
      return (
        <div className={`${className} rounded-lg bg-[#00A1E0] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M18.5 10.2a4.4 4.4 0 0 0-3.6-2.5 5 5 0 0 0-9.1 1.6A3.8 3.8 0 0 0 3 13a3.9 3.9 0 0 0 3.9 3.9h11.1a3.4 3.4 0 0 0 .5-6.7z" />
          </svg>
        </div>
      );

    case 'shopify':
      return (
        <div className={`${className} rounded-lg bg-[#95BF47] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
            <path d="M6.5 8h11l1.2 11.5a1 1 0 0 1-1 1.1H6.3a1 1 0 0 1-1-1.1L6.5 8z" fill="#5E8E3E" />
            <path d="M9.5 8V6.3a2.5 2.5 0 0 1 5 0V8" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M13.6 11.6c-.4-.2-.9-.3-1.4-.3-1 0-1.6.5-1.6 1.2 0 .8.6 1.1 1.4 1.4.8.3 1.2.6 1.2 1.2 0 .7-.7 1.2-1.7 1.2-.7 0-1.3-.2-1.7-.5" stroke="white" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'stripe':
      return (
        <div className={`${className} rounded-lg bg-[#635BFF] flex items-center justify-center text-white shadow-2xs shrink-0 font-black text-base`}>
          <span>S</span>
        </div>
      );

    case 'tiktok':
      return (
        <div className={`${className} rounded-lg bg-[#010101] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5">
            <path fill="#25F4EE" d="M18.8 6.4a4.6 4.6 0 0 1-3.6-4.1V2h-3v13a2.7 2.7 0 1 1-2-2.6V9.3a5.8 5.8 0 1 0 5.1 5.7V8.7a7.8 7.8 0 0 0 4.5 1.4V7.2c-.3 0-.7-.3-1-.8z" transform="translate(-0.8 -0.6)" />
            <path fill="#FE2C55" d="M18.8 6.4a4.6 4.6 0 0 1-3.6-4.1V2h-3v13a2.7 2.7 0 1 1-2-2.6V9.3a5.8 5.8 0 1 0 5.1 5.7V8.7a7.8 7.8 0 0 0 4.5 1.4V7.2c-.3 0-.7-.3-1-.8z" transform="translate(0.7 0.6)" />
            <path fill="#FFFFFF" d="M18.8 6.4a4.6 4.6 0 0 1-3.6-4.1V2h-3v13a2.7 2.7 0 1 1-2-2.6V9.3a5.8 5.8 0 1 0 5.1 5.7V8.7a7.8 7.8 0 0 0 4.5 1.4V7.2c-.3 0-.7-.3-1-.8z" />
          </svg>
        </div>
      );

    case 'braze':
      return (
        <div className={`${className} rounded-lg bg-[#341C58] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <span className="font-black text-sm tracking-tight text-[#FA5246]">B</span>
        </div>
      );

    case 'klaviyo':
      return (
        <div className={`${className} rounded-lg bg-[#1C1B1A] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
            <path d="M5 6h14l-3.8 6L19 18H5V6z" />
          </svg>
        </div>
      );

    case 'flipkart':
      return (
        <div className={`${className} rounded-lg bg-[#2874F0] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <path d="M9.4 7.2V6a2.6 2.6 0 0 1 5.2 0v1.2" stroke="#FFE70C" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M5.6 7.5h12.8l.9 11.6a1.5 1.5 0 0 1-1.5 1.6H6.2a1.5 1.5 0 0 1-1.5-1.6l.9-11.6z" fill="#FFE70C" />
            <path d="M14.2 10.6h-1.1c-.6 0-.9.3-.9.9v1h1.8l-.3 1.8h-1.5v4.3h-2.1v-4.3H8.9v-1.8h1.2v-.9c0-1.6 1-2.6 2.7-2.6.6 0 1.2.1 1.5.2l-.1 1.4z" fill="#2874F0" />
          </svg>
        </div>
      );

    case 'amazon_in':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <path d="M14.8 14.3c-.2-.3-.3-.6-.3-1.2V9.3c0-1.6.1-3-1-4.1-.9-.9-2.4-1.2-3.6-1.2-2.2 0-4.2.8-4.7 3.1-.1.3.1.4.3.5l1.9.2c.2 0 .3-.2.4-.4.3-1 1.1-1.5 2-1.5.5 0 1.1.2 1.4.7.4.5.3 1.2.3 1.8v.3c-1.4.2-3.3.3-4.6.9-1.5.6-2.5 1.9-2.5 3.6 0 2.2 1.4 3.3 3.2 3.3 1.5 0 2.3-.4 3.5-1.6.4.6.5.9 1.2 1.4.2.1.4.1.5 0 .4-.4 1.3-1.1 1.8-1.5.2-.1.2-.3.2-.5zm-3.3-2.6c0 .9 0 1.6-.4 2.3-.4.6-.9 1-1.6 1-.9 0-1.4-.7-1.4-1.7 0-2 1.8-2.3 3.4-2.3v.7z" fill="#111827" />
            <path d="M4.2 17.6c4.1 2.9 10.1 2.9 14.4.4" stroke="#FF9900" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M16.9 16.8l2.5.4-.5 2.4" stroke="#FF9900" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      );

    case 'myntra':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <path d="M3.8 18.2L7.4 6.6c.4-1.2 2-1.2 2.4 0l2.1 6.7-2.6 4.9H3.8z" fill="#F41CB2" />
            <path d="M8.7 6.8l3.3 9.7 2.1-4.1-2.9-5.8c-.4-.9-2.1-.8-2.5.2z" fill="#E72744" />
            <path d="M15.3 6.8l-3.3 9.7-2.1-4.1 2.9-5.8c.4-.9 2.1-.8 2.5.2z" fill="#FD913C" />
            <path d="M20.2 18.2L16.6 6.6c-.4-1.2-2-1.2-2.4 0l-2.1 6.7 2.6 4.9h5.5z" fill="#F05524" />
          </svg>
        </div>
      );

    case 'nykaa':
      return (
        <div className={`${className} rounded-lg bg-[#FC2779] flex items-center justify-center text-white shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <path d="M6.4 17.4V7.2c0-.4.5-.6.8-.3l9.2 9.8c.3.3.8.1.8-.3V6.6" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5.5 20.1c4.1-1 8.8-1 13 0" stroke="#FFE4F0" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'swiggy_instamart':
      return (
        <div className={`${className} rounded-lg bg-white border border-[#E1E5EA] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <path
              d="M12 2.4c-4.2 0-7.4 3.2-7.4 7.3 0 4.8 6.1 10.9 7 11.8.2.2.6.2.8 0 .9-.9 7-7 7-11.8 0-4.1-3.2-7.3-7.4-7.3z"
              fill="#FF5200"
            />
            <path
              d="M14.6 7.8c0-.9-.9-1.5-2.6-1.5-1.6 0-2.6.7-2.6 1.7 0 1 .8 1.5 2.5 1.8 1.9.3 3.2.8 3.2 2.3 0 1.4-1.3 2.3-3.2 2.3-1.6 0-2.7-.5-3-1.4"
              stroke="#FFFFFF"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'tata_neu':
      return (
        <div className={`${className} rounded-lg bg-[#140E26] flex items-center justify-center shadow-2xs shrink-0`}>
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
            <defs>
              <linearGradient id="tata-neu-grad" x1="5" y1="5" x2="19" y2="19" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0096FF" />
                <stop offset="50%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#EC4899" />
              </linearGradient>
            </defs>
            <path
              d="M6.2 18.2V6.3c0-.5.6-.8 1-.4l9.6 11.8c.4.4 1 .1 1-.4V5.8"
              stroke="url(#tata-neu-grad)"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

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
