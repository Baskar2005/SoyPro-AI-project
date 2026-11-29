import React from 'react';
import {
  LayoutDashboard,
  LineChart,
  Sparkles,
  ClipboardCheck,
  Scale,
  Warehouse,
  SlidersHorizontal,
  FileSpreadsheet,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'market', label: 'Market Intelligence', icon: LineChart },
  { id: 'forecasting', label: 'Price Forecasting', icon: Sparkles },
  { id: 'planner', label: 'Procurement Planner', icon: ClipboardCheck },
  { id: 'sourcing', label: 'Sourcing Comparison', icon: Scale },
  { id: 'inventory', label: 'Inventory Monitoring', icon: Warehouse },
  { id: 'simulator', label: 'Scenario Simulator', icon: SlidersHorizontal },
  { id: 'reports', label: 'Reports & Analytics', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function SidebarLayout({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  onBackToLanding,
  children,
}) {
  return (
    <div className="flex min-h-screen bg-[#F8F6F1] text-[#1C2420]">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden flex-col border-r border-[#E4E0D8] bg-white transition-all duration-200 md:flex ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#E4E0D8] px-3.5">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded bg-[#1B4332] font-mono-tabular text-[11px] font-bold text-[#F8F6F1]">
                SP
              </div>
              <span className="text-xs font-bold tracking-wider text-[#1C2420]">SOYPRO AI</span>
            </div>
          )}
          <button
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded p-1.5 text-[#535E58] hover:bg-[#F2EFE8] hover:text-[#1C2420]"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#1B4332] text-[#F8F6F1]'
                    : 'text-[#535E58] hover:bg-[#F2EFE8] hover:text-[#1C2420]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#F8F6F1]' : 'text-[#5C6B57]'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-[#E4E0D8] p-2">
          <a
            href="./judge-validation/"
            title="Judge Validation Portal"
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#5C6B57] hover:bg-[#F2EFE8] hover:text-[#1C2420]"
          >
            <ClipboardCheck className="h-4 w-4 shrink-0 text-[#5C6B57]" />
            {!collapsed && <span>Judge Validation</span>}
          </a>
          <button
            onClick={onBackToLanding}
            title="Return to Landing Page"
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium text-[#535E58] hover:bg-[#F2EFE8] hover:text-[#1C2420]"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[#5C6B57]" />
            {!collapsed && <span>Product Overview</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Navigation Strip */}
        <header className="no-print flex items-center justify-between border-b border-[#E4E0D8] bg-white px-4 py-2.5 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#1B4332] font-mono-tabular text-[11px] font-bold text-[#F8F6F1]">
              SP
            </div>
            <span className="text-xs font-bold tracking-wider">SOYPRO AI</span>
          </div>
          <select
            aria-label="Select dashboard module"
            value={activeTab}
            onChange={(e) => onSelectTab(e.target.value)}
            className="rounded border border-[#E4E0D8] bg-[#FAF9F5] px-2.5 py-1.5 text-xs font-medium text-[#1C2420]"
          >
            {NAV_ITEMS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
