import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Trash2, CreditCard as Edit, Eye, Calendar } from 'lucide-react';

interface QRCodeItem {
  id: string;
  short_code: string;
  qr_type: string;
  content: Record<string, string>;
  color: string;
  bg_color: string;
  size: number;
  error_level: string;
  created_at: string;
  clickCount?: number;
}

interface QRCodesListProps {
  onEdit: (qrCode: QRCodeItem) => void;
  refreshTrigger?: number;
}

export function QRCodesList({ onEdit, refreshTrigger }: QRCodesListProps) {
  const [qrCodes, setQrCodes] = useState<QRCodeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQRCodes();
  }, [refreshTrigger]);

  const loadQRCodes = async () => {
    try {
      const { data: codes, error } = await supabase
        .from('qr_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (codes) {
        const codesWithClicks = await Promise.all(
          codes.map(async (code) => {
            const { data: clicks } = await supabase
              .from('qr_clicks')
              .select('id', { count: 'exact', head: true })
              .eq('qr_code_id', code.id);

            return {
              ...code,
              clickCount: clicks?.length || 0
            };
          })
        );

        setQrCodes(codesWithClicks);
      }
    } catch (error) {
      console.error('Error loading QR codes:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteQRCode = async (id: string) => {
    if (!confirm('Are you sure you want to delete this QR code?')) return;

    try {
      const { error } = await supabase
        .from('qr_codes')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setQrCodes(qrCodes.filter(code => code.id !== id));
    } catch (error) {
      console.error('Error deleting QR code:', error);
      alert('Failed to delete QR code');
    }
  };

  const getContentPreview = (qrType: string, content: Record<string, string>) => {
    switch (qrType) {
      case 'url':
        return content.url || '';
      case 'email':
        return content.email || '';
      case 'phone':
        return content.phone || '';
      case 'sms':
        return `SMS: ${content.phone || ''}`;
      case 'wifi':
        return `WiFi: ${content.ssid || ''}`;
      case 'vcard':
        return `${content.firstName || ''} ${content.lastName || ''}`;
      case 'text':
        return content.text?.substring(0, 50) || '';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-200 rounded w-1/3"></div>
          <div className="h-24 bg-slate-200 rounded"></div>
          <div className="h-24 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (qrCodes.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200 text-center">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Eye className="w-8 h-8 text-slate-400" />
        </div>
        <h3 className="text-xl font-semibold text-slate-900 mb-2">No QR Codes Yet</h3>
        <p className="text-slate-600">Create your first QR code to see it listed here</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
      <h3 className="text-2xl font-semibold text-slate-900 mb-6">Your QR Codes</h3>

      <div className="space-y-3">
        {qrCodes.map((qrCode) => (
          <div
            key={qrCode.id}
            className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-2">
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full uppercase">
                    {qrCode.qr_type}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">
                    {qrCode.short_code}
                  </span>
                </div>

                <p className="text-sm text-slate-900 font-medium mb-1 truncate">
                  {getContentPreview(qrCode.qr_type, qrCode.content)}
                </p>

                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {new Date(qrCode.created_at).toLocaleDateString()}
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" />
                    {qrCode.clickCount || 0} clicks
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onEdit(qrCode)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  title="Edit"
                >
                  <Edit className="w-5 h-5" />
                </button>
                <button
                  onClick={() => deleteQRCode(qrCode.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
