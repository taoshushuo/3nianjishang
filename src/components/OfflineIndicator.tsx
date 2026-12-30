import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export default function OfflineIndicator() {
  const online = useOnlineStatus();
  if (online) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-2xl bg-[#1A222D] text-white text-xs font-bold shadow-lg inline-flex items-center gap-2 pop-in whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FF9600]" />
      当前离线 · 本地记录正常保存
    </div>
  );
}
