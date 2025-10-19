import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { TrendingUp, Monitor, Smartphone, Tablet, Globe, Download } from 'lucide-react';

interface AdvancedAnalyticsProps {
  qrCodeId: string;
  shortCode: string;
}

interface DeviceStats {
  mobile: number;
  desktop: number;
  tablet: number;
  other: number;
}

interface LocationStats {
  country: string;
  count: number;
}

interface TimeSeriesData {
  date: string;
  count: number;
}

export function AdvancedAnalytics({ qrCodeId, shortCode }: AdvancedAnalyticsProps) {
  const [deviceStats, setDeviceStats] = useState<DeviceStats>({ mobile: 0, desktop: 0, tablet: 0, other: 0 });
  const [locationStats, setLocationStats] = useState<LocationStats[]>([]);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [totalClicks, setTotalClicks] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdvancedStats();
    const interval = setInterval(loadAdvancedStats, 30000);
    return () => clearInterval(interval);
  }, [qrCodeId]);

  const loadAdvancedStats = async () => {
    try {
      const { data: clicks, error } = await supabase
        .from('qr_clicks')
        .select('clicked_at, device_type, country, user_agent')
        .eq('qr_code_id', qrCodeId);

      if (error) throw error;

      const total = clicks?.length || 0;
      setTotalClicks(total);

      const devices: DeviceStats = { mobile: 0, desktop: 0, tablet: 0, other: 0 };
      const locations: { [key: string]: number } = {};
      const timeSeries: { [key: string]: number } = {};

      clicks?.forEach(click => {
        const deviceType = click.device_type?.toLowerCase() || 'other';
        if (deviceType.includes('mobile')) {
          devices.mobile++;
        } else if (deviceType.includes('tablet')) {
          devices.tablet++;
        } else if (deviceType.includes('desktop')) {
          devices.desktop++;
        } else {
          const ua = click.user_agent?.toLowerCase() || '';
          if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
            devices.mobile++;
          } else if (ua.includes('tablet') || ua.includes('ipad')) {
            devices.tablet++;
          } else {
            devices.desktop++;
          }
        }

        const country = click.country || 'Unknown';
        locations[country] = (locations[country] || 0) + 1;

        const date = new Date(click.clicked_at).toLocaleDateString();
        timeSeries[date] = (timeSeries[date] || 0) + 1;
      });

      setDeviceStats(devices);
      setLocationStats(
        Object.entries(locations)
          .map(([country, count]) => ({ country, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      );

      const sortedDates = Object.entries(timeSeries)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      setTimeSeriesData(sortedDates);
    } catch (error) {
      console.error('Error loading advanced stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = async () => {
    try {
      const { data: clicks, error } = await supabase
        .from('qr_clicks')
        .select('clicked_at, device_type, browser, country, city, user_agent')
        .eq('qr_code_id', qrCodeId)
        .order('clicked_at', { ascending: false });

      if (error) throw error;

      const headers = ['Date/Time', 'Device Type', 'Browser', 'Country', 'City', 'User Agent'];
      const csvContent = [
        headers.join(','),
        ...(clicks || []).map(click =>
          [
            new Date(click.clicked_at).toLocaleString(),
            click.device_type || 'Unknown',
            click.browser || 'Unknown',
            click.country || 'Unknown',
            click.city || 'Unknown',
            `"${(click.user_agent || 'Unknown').replace(/"/g, '""')}"`
          ].join(',')
        )
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `qr-analytics-${shortCode}-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting CSV:', error);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/3"></div>
          <div className="h-40 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  const maxCount = Math.max(...timeSeriesData.map(d => d.count), 1);

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-2xl font-semibold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-blue-600" />
            Advanced Analytics
          </h3>
          <p className="text-slate-600 mt-1">Detailed insights for QR code: {shortCode}</p>
        </div>
        <button
          onClick={exportToCSV}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-lg"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
          <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Monitor className="w-5 h-5 text-blue-600" />
            Device Breakdown
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-slate-600" />
                <span className="text-sm text-slate-700">Mobile</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full"
                    style={{ width: `${totalClicks ? (deviceStats.mobile / totalClicks) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-slate-900 w-8 text-right">
                  {deviceStats.mobile}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-slate-600" />
                <span className="text-sm text-slate-700">Desktop</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-600 rounded-full"
                    style={{ width: `${totalClicks ? (deviceStats.desktop / totalClicks) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-slate-900 w-8 text-right">
                  {deviceStats.desktop}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tablet className="w-4 h-4 text-slate-600" />
                <span className="text-sm text-slate-700">Tablet</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full"
                    style={{ width: `${totalClicks ? (deviceStats.tablet / totalClicks) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-sm font-semibold text-slate-900 w-8 text-right">
                  {deviceStats.tablet}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
          <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-blue-600" />
            Top Locations
          </h4>
          {locationStats.length > 0 ? (
            <div className="space-y-3">
              {locationStats.map((location, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-sm text-slate-700">{location.country}</span>
                  <div className="flex items-center gap-3">
                    <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{ width: `${totalClicks ? (location.count / totalClicks) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-slate-900 w-8 text-right">
                      {location.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No location data available yet</p>
          )}
        </div>
      </div>

      <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
        <h4 className="text-lg font-semibold text-slate-900 mb-4">Scans Over Time</h4>
        {timeSeriesData.length > 0 ? (
          <div className="space-y-2">
            {timeSeriesData.slice(-14).map((data, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <span className="text-xs text-slate-600 w-24">{data.date}</span>
                <div className="flex-1 h-6 bg-slate-200 rounded overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-blue-600 flex items-center px-2"
                    style={{ width: `${(data.count / maxCount) * 100}%`, minWidth: data.count > 0 ? '24px' : '0' }}
                  >
                    {data.count > 0 && (
                      <span className="text-xs font-semibold text-white">{data.count}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No scan data available yet</p>
        )}
      </div>
    </div>
  );
}
