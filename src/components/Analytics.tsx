import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { TrendingUp, Eye, Calendar, ExternalLink } from 'lucide-react';

interface AnalyticsProps {
  qrCodeId: string;
  shortCode: string;
}

interface ClickStats {
  totalClicks: number;
  last24Hours: number;
  last7Days: number;
  recentClicks: Array<{
    clicked_at: string;
    user_agent?: string;
  }>;
}

export function Analytics({ qrCodeId, shortCode }: AnalyticsProps) {
  const [stats, setStats] = useState<ClickStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 10000);
    return () => clearInterval(interval);
  }, [qrCodeId]);

  const loadStats = async () => {
    try {
      const { data: clicks, error } = await supabase
        .from('qr_clicks')
        .select('clicked_at, user_agent')
        .eq('qr_code_id', qrCodeId)
        .order('clicked_at', { ascending: false });

      if (error) throw error;

      const now = new Date();
      const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const totalClicks = clicks?.length || 0;
      const last24Hours = clicks?.filter(c => new Date(c.clicked_at) > last24h).length || 0;
      const last7Days = clicks?.filter(c => new Date(c.clicked_at) > last7d).length || 0;

      setStats({
        totalClicks,
        last24Hours,
        last7Days,
        recentClicks: clicks?.slice(0, 5) || []
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/3"></div>
          <div className="h-20 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
      <h3 className="text-2xl font-semibold text-slate-900 mb-2 flex items-center gap-2">
        <TrendingUp className="w-6 h-6 text-blue-600" />
        Analytics Dashboard
      </h3>
      <p className="text-slate-600 mb-6">Track engagement with your QR code (Code: {shortCode})</p>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
          <div className="flex items-center gap-2 mb-2">
            <Eye className="w-5 h-5 text-blue-600" />
            <p className="text-sm font-medium text-slate-700">Total</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats?.totalClicks || 0}</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200">
          <div className="flex items-center gap-2 mb-2">
            <Calendar className="w-5 h-5 text-green-600" />
            <p className="text-sm font-medium text-slate-700">24 Hours</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats?.last24Hours || 0}</p>
        </div>

        <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-4 border border-amber-200">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5 text-amber-600" />
            <p className="text-sm font-medium text-slate-700">7 Days</p>
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats?.last7Days || 0}</p>
        </div>
      </div>

      {stats && stats.recentClicks.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Recent Activity</h4>
          <div className="space-y-2">
            {stats.recentClicks.map((click, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-200">
                <span className="text-sm text-slate-600">
                  {new Date(click.clicked_at).toLocaleString()}
                </span>
                <span className="text-xs text-slate-500 truncate max-w-[200px]">
                  {click.user_agent?.substring(0, 50) || 'Unknown device'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
