import React from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  CalendarDays,
  Coins,
  FileLock2,
  Landmark,
  MessageCircle,
  Receipt,
  ScanBarcode,
  ShieldAlert,
  ShoppingBag,
  Zap,
} from 'lucide-react';
import { ToolMeta } from '../data/toolsConfig';

export const ToolIcon: React.FC<{
  name: ToolMeta['iconName'];
  className?: string;
}> = ({ name, className = 'w-5 h-5' }) => {
  switch (name) {
    case 'receipt':
      return <Receipt className={className} aria-hidden="true" />;
    case 'shopping-bag':
      return <ShoppingBag className={className} aria-hidden="true" />;
    case 'landmark':
      return <Landmark className={className} aria-hidden="true" />;
    case 'arrow-left-right':
      return <ArrowLeftRight className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    case 'zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'coins':
      return <Coins className={className} aria-hidden="true" />;
    case 'scan-barcode':
      return <ScanBarcode className={className} aria-hidden="true" />;
    case 'calendar-days':
      return <CalendarDays className={className} aria-hidden="true" />;
    case 'shield-alert':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'file-lock':
      return <FileLock2 className={className} aria-hidden="true" />;
    case 'message-circle':
      return <MessageCircle className={className} aria-hidden="true" />;
  }
};
