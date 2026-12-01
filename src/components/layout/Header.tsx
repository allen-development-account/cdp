import React, { useState } from 'react';
import { useCDP } from '../../context/CDPContext';
import {
  ShieldAlert,
  Bell,
  CheckCircle2,
  Layers,
  Ghost,
  FlaskConical,
  RotateCcw
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    isDemoMode,
    toggleDemoMode,
    isGhostUser,
    toggleGhostUser,
    resetToDefaults,
    terminalLogs
  } = useCDP();

  const [showNotifications, setShowNotifications] = useState(false);

  const recentAlerts = terminalLogs.filter(l => l.level === 'warn' || l.level === 'ai' || l.level === 'success').slice(0, 5);

  return (
    <header className="h-14 bg-[#1E1E1E] text-white px-4 flex items-center justify-between shrink-0 z-30 select-none border-b border-[#333333]">
      {/* Left: XLR8 Global Brand & Platform Switcher */}
      <div className="flex items-center space-x-3">
        {/* XLR8 Platform Logo Icon (Real-Time CDP Unified Customer Nexus) + Product Name */}
        <div className="flex items-center space-x-2.5">
          <div 
            className="w-7 h-7 rounded bg-gradient-to-br from-[#1473E6] via-[#0D66D0] to-[#084A9E] border border-[#3889EB]/50 flex items-center justify-center shadow-xs"
            title="Realtime CDP - Customer Data Platform"
          >
            <svg 
              viewBox="0 0 24 24" 
              className="w-4 h-4 text-white" 
              fill="none" 
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Central Unified Customer Profile Core */}
              <circle cx="12" cy="12" r="3" fill="white" />
              {/* Converging CDP Nodes: Ingestion, Graph, Destinations */}
              <circle cx="12" cy="4" r="1.6" fill="#90CAF9" />
              <circle cx="4.8" cy="16.5" r="1.6" fill="#90CAF9" />
              <circle cx="19.2" cy="16.5" r="1.6" fill="#90CAF9" />
              {/* Interconnection links */}
              <path d="M12 7V9M6.8 15L9.6 13.4M17.2 15L14.4 13.4" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              {/* Continuous Realtime CDP Orbital Cycle */}
              <circle cx="12" cy="12" r="7.8" stroke="white" strokeWidth="1.2" strokeDasharray="2.5 2.5" strokeOpacity="0.75" />
            </svg>
          </div>
          <div className="flex items-center space-x-2">
            <span className="font-bold text-sm tracking-tight text-white">Realtime CDP</span>
          </div>
        </div>
      </div>

      {/* Right: Controls & Profile */}
      <div className="flex items-center space-x-2 shrink-0">
        {/* Reset Action */}
        <button
          id="header-btn-reset"
          onClick={resetToDefaults}
          className="h-8 px-2.5 rounded-lg flex items-center space-x-1.5 backdrop-blur-md transition-all cursor-pointer relative text-[11px] font-semibold whitespace-nowrap shrink-0 bg-white/5 hover:bg-white/12 text-[#A0A0A0] hover:text-white border border-white/10 hover:border-white/20"
          title={isDemoMode ? 'Reset demo data to initial state' : 'Reset workspace to clean fresh state'}
          aria-label="Reset"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0 text-[#38BDF8]" />
          <span>Reset</span>
        </button>

        {/* Ghost User Mode Toggle (Clean Private Session - Never shows demo content) */}
        <button
          id="header-btn-ghost-user"
          onClick={toggleGhostUser}
          className={`w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-md transition-all cursor-pointer relative shrink-0 ${
            isGhostUser
              ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/40 shadow-xs'
              : 'bg-white/5 hover:bg-white/12 text-[#A0A0A0] hover:text-white border border-white/10 hover:border-white/20'
          }`}
          title={isGhostUser ? 'Ghost User Session Active (Clean slate, zero demo data)' : 'Enable Ghost User Clean Session (Zero demo data)'}
          aria-label="Toggle Ghost User Session"
        >
          <Ghost className={`w-4 h-4 transition-transform duration-200 ${isGhostUser ? 'text-sky-200 scale-105' : 'text-[#8C9BAE]'}`} />
          {isGhostUser && (
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 absolute top-1.5 right-1.5 ring-2 ring-[#1E1E1E]" />
          )}
        </button>

        {/* Dedicated Demo Mode Toggle Icon Button (Disabled by default; click to load sample data) */}
        <button
          id="header-btn-demo-mode"
          onClick={toggleDemoMode}
          className={`h-8 px-2.5 rounded-lg flex items-center space-x-1.5 backdrop-blur-md transition-all cursor-pointer relative text-[11px] font-semibold whitespace-nowrap shrink-0 ${
            isDemoMode
              ? 'bg-blue-500/20 hover:bg-blue-500/30 text-blue-200 border border-blue-400/40 shadow-xs ring-1 ring-blue-400/20'
              : 'bg-white/5 hover:bg-white/12 text-[#A0A0A0] hover:text-white border border-white/10 hover:border-white/20'
          }`}
          title={isDemoMode ? 'Demo Mode Enabled — Showing sample CDP data (click to return to clean state)' : 'Enable Demo Mode to populate sample enterprise CDP data'}
          aria-label="Toggle Demo Mode"
        >
          <FlaskConical className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${isDemoMode ? 'text-sky-300 scale-105' : 'text-[#8C9BAE]'}`} />
          <span className="hidden sm:inline">{isDemoMode ? 'Demo On' : 'Demo'}</span>
        </button>

        {/* Notifications & System Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-8 h-8 rounded text-[#CCCCCC] hover:text-white hover:bg-[#2C2C2C] flex items-center justify-center transition-colors relative"
            title="Realtime CDP System Alerts"
          >
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-[#1473E6] absolute top-1.5 right-1.5 ring-2 ring-[#1E1E1E]" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-1.5 w-80 bg-[#262626] rounded-md shadow-2xl border border-[#3E3E3E] p-3 z-50 animate-in fade-in slide-in-from-top-1 text-xs">
              <div className="flex items-center justify-between border-b border-[#383838] pb-2 mb-2">
                <span className="text-xs font-semibold text-white">System Notifications</span>
                <span className="text-[10px] bg-[#1473E6]/20 text-[#64B5F6] font-semibold px-1.5 py-0.5 rounded">
                  Platform Live
                </span>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {recentAlerts.map(alert => (
                  <div key={alert.id} className="p-2 rounded bg-[#303030] border border-[#3E3E3E] text-xs flex items-start space-x-2">
                    <div className="mt-0.5">
                      {alert.level === 'warn' ? (
                        <ShieldAlert className="w-3.5 h-3.5 text-[#93C5FD]" />
                      ) : alert.level === 'ai' ? (
                        <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-white text-[11px] uppercase tracking-tight">{alert.tag}</span>
                        <span className="text-[10px] text-[#888888] font-mono">{alert.timestamp}</span>
                      </div>
                      <p className="text-[#CCCCCC] text-[11px] leading-snug mt-0.5 truncate">{alert.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar (Spectrum circle avatar) */}
        <div className="w-7 h-7 rounded-full bg-[#383838] border border-[#505050] flex items-center justify-center font-bold text-xs text-white" title="Realtime CDP Admin">
          A
        </div>
      </div>
    </header>
  );
};

