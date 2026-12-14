import React from 'react';
import {
  LayoutDashboard,
  Waves,
  Mountain,
  Wind,
  Activity,
  Map,
  History,
  BarChart3,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { NavPageId } from '../types/hazard';

interface NavItem {
  id: NavPageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'flood', label: 'Flood Intelligence', icon: Waves },
  { id: 'landslide', label: 'Landslide Intelligence', icon: Mountain },
  { id: 'cyclone', label: 'Cyclone Monitoring', icon: Wind },
  { id: 'earthquake', label: 'Earthquake Monitoring', icon: Activity },
  { id: 'map', label: 'Interactive Risk Map', icon: Map },
  { id: 'historical', label: 'Historical Analysis', icon: History },
  { id: 'models', label: 'Model Performance', icon: BarChart3 },
  { id: 'about', label: 'About the Project', icon: BookOpen },
];

interface SidebarProps {
  activePage: NavPageId;
  onSelectPage: (page: NavPageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (id: NavPageId) => {
    onSelectPage(id);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#0B111E] border-r border-slate-800/80 flex flex-col justify-between transition-all duration-200 ${
          collapsed ? 'lg:w-[70px]' : 'lg:w-[252px]'
        } ${mobileOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Primary Navigation"
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="h-14 px-4 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-4 h-4 text-cyan-400" />
              </div>
              {!collapsed ? (
                <span className="font-display font-semibold text-sm text-slate-100 truncate">
                  HazardWatch
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors shrink-0"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded text-slate-400 hover:text-slate-100"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-300 border border-cyan-500/25'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </button>
              );
            })}
          </nav>
        </div>

        {!collapsed ? (
          <div className="p-3.5 border-t border-slate-800/80 text-[11px] text-slate-500 space-y-1">
            <div className="text-slate-400 font-medium">Academic Prototype</div>
            <p className="leading-relaxed">
              Not an official emergency-warning system. Consult IMD, NDMA, CWC, and NCS/USGS for advisories.
            </p>
          </div>
        ) : null}
      </aside>
    </>
  );
};
