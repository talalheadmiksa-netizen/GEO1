export class ConnectionStatusHelper {
  /** Button action label i18n key — "Disconnect" / "Connect" / "Connecting…" */
  static getActionLabelKey(status: string): string {
    const map: Record<string, string> = {
      connected:    'dashboard.disconnect',
      connecting:   'dashboard.connectingDots',
      disconnected: 'dashboard.connect',
    };
    return map[status] ?? '';
  }

  /** Status badge text i18n key — "Online" / "Reconnecting" / "Offline" */
  static getBadgeLabelKey(status: string): string {
    const map: Record<string, string> = {
      connected:    'dashboard.online',
      connecting:   'dashboard.reconnecting',
      disconnected: 'dashboard.offline',
    };
    return map[status] ?? '';
  }

  /** Map panel live-status label i18n key — "Live enabled" / "Reconnecting…" / "Live disabled" */
  static getMapLabelKey(status: string): string {
    const map: Record<string, string> = {
      connected:    'map.liveEnabled',
      connecting:   'map.liveReconnecting',
      disconnected: 'map.liveDisabled',
    };
    return map[status] ?? '';
  }

  /** Tailwind classes for the connect/disconnect action button */
  static getButtonClass(status: string): string {
    const map: Record<string, string> = {
      connected:    'border-red-500 text-red-500 hover:bg-red-50',
      connecting:   'border-gray-300 text-gray-400 cursor-not-allowed opacity-70',
      disconnected: 'border-emerald-500 text-emerald-600 hover:bg-emerald-50',
    };
    return map[status] ?? '';
  }

  /** Tailwind classes for the status badge pill */
  static getBadgeClass(status: string): string {
    const map: Record<string, string> = {
      connected:    'text-emerald-600 bg-emerald-50',
      connecting:   'text-yellow-600 bg-yellow-50',
      disconnected: 'text-red-600 bg-red-50',
    };
    return map[status] ?? '';
  }

  /** Tailwind classes for the animated status dot */
  static getDotClass(status: string): string {
    const map: Record<string, string> = {
      connected:    'bg-emerald-500 animate-pulse',
      connecting:   'bg-yellow-500 animate-pulse',
      disconnected: 'bg-red-500',
    };
    return map[status] ?? '';
  }
}
