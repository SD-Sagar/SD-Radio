import { Home, MapPin, Globe, Flag, Library, Radio, Settings } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: typeof Home;
  primaryMobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', shortLabel: 'Home', icon: Home, primaryMobile: true },
  { to: '/india', label: 'India', shortLabel: 'India', icon: MapPin, primaryMobile: true },
  { to: '/world', label: 'World', shortLabel: 'World', icon: Globe, primaryMobile: true },
  { to: '/countries', label: 'Countries', shortLabel: 'Countries', icon: Flag, primaryMobile: true },
  { to: '/my-radio', label: 'My Radio', shortLabel: 'Library', icon: Library, primaryMobile: true },
  { to: '/dial', label: 'FM Dial', shortLabel: 'Dial', icon: Radio, primaryMobile: false },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, primaryMobile: false },
];
