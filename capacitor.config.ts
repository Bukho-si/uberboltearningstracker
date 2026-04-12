import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.earningstracker',
  appName: 'Driver Earnings Tracker',
  webDir: 'dist',
  server: {
    url: 'https://614957d0-8dc7-4e50-bfff-7b5a51bbefe8.lovableproject.com?forceHideBadge=true',
    cleartext: true
  }
};

export default config;
