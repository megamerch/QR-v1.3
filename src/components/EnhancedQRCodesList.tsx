import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Trash2, CreditCard as Edit, Eye, Calendar, Search, Filter, Tag, Clock } from 'lucide-react';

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
  title?: string;
  tags?: string[];
  expires_at?: string;
  is_active: boolean;
  clickCount?: number;
}

interface EnhancedQRCodesListProps {
  onEdit: (qrCode: QRCodeItem) => void;
  refreshTrigger?: number;
}

export function EnhancedQRCodesList({ onEdit, refreshTrigger }: EnhancedQRCodesListProps) {
  const [qrCodes, setQrCodes] = useState<QRCodeItem[]>([]);
  const [filteredCodes, setFilteredCodes] = useState<QRCodeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [allTags, setAllTags] = useState<string[]>([]);

  useEffect(() => {
    loadQRCodes();
  }, [refreshTrigger]);

  useEffect(() => {
    filterQRCodes();
  }, [qrCodes, searchTerm, filterType, filterTag]);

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
            const { count } = await supabase
              .from('qr_clicks')
              .select('*', { count: 'exact', head: true })
              .eq('qr_code_id', code.id);

            return {
              ...code,
              clickCount: count || 0
            };
          })
        );

        setQrCodes(codesWithClicks);

        const tags = new Set<string>();
        codesWithClicks.forEach(code => {
          code.tags?.forEach(tag => tags.add(tag));
        });
        setAllTags(Array.from(tags));
      }
    } catch (error) {
      console.error('Error loading QR codes:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterQRCodes = () => {
    let filtered = [...qrCodes];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(code => {
        const contentStr = JSON.stringify(code.content).toLowerCase();
        const titleStr = (code.title || '').toLowerCase();
        const codeStr = code.short_code.toLowerCase();
        return contentStr.includes(term) || titleStr.includes(term) || codeStr.includes(term);
      });
    }

    if (filterType !== 'all') {
      filtered = filtered.filter(code => code.qr_type === filterType);
    }

    if (filterTag !== 'all') {
      filtered = filtered.filter(code => code.tags?.includes(filterTag));
    }

    setFilteredCodes(filtered);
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

  const toggleActive = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('qr_codes')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      setQrCodes(qrCodes.map(code =>
        code.id === id ? { ...code, is_active: !currentStatus } : code
      ));
    } catch (error) {
      console.error('Error toggling QR code status:', error);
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

  const isExpired = (expiresAt?: string) => {
    if (!expiresAt) return false;
    return new Date(expiresAt) < new Date();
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

  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-2xl font-semibold text-slate-900">Your QR Codes</h3>
        <span className="text-sm text-slate-600">
          {filteredCodes.length} of {qrCodes.length} codes
        </span>
      </div>

      <div className="mb-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search QR codes..."
            className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              >
                <option value="all">All Types</option>
                <option value="url">URL</option>
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="sms">SMS</option>
                <option value="wifi">WiFi</option>
                <option value="vcard">vCard</option>
                <option value="text">Text</option>
              </select>
            </div>
          </div>

          {allTags.length > 0 && (
            <div className="flex-1">
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select
                  value={filterTag}
                  onChange={(e) => setFilterTag(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                >
                  <option value="all">All Tags</option>
                  {allTags.map(tag => (
                    <option key={tag} value={tag}>{tag}</option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {filteredCodes.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Eye className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-xl font-semibold text-slate-900 mb-2">
            {qrCodes.length === 0 ? 'No QR Codes Yet' : 'No Matching QR Codes'}
          </h3>
          <p className="text-slate-600">
            {qrCodes.length === 0
              ? 'Create your first QR code to see it listed here'
              : 'Try adjusting your search or filters'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredCodes.map((qrCode) => {
            const expired = isExpired(qrCode.expires_at);
            return (
              <div
                key={qrCode.id}
                className={`border rounded-xl p-4 hover:shadow-md transition-all ${
                  !qrCode.is_active || expired
                    ? 'border-slate-200 bg-slate-50 opacity-60'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    {qrCode.title && (
                      <h4 className="text-base font-semibold text-slate-900 mb-1">
                        {qrCode.title}
                      </h4>
                    )}

                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full uppercase">
                        {qrCode.qr_type}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {qrCode.short_code}
                      </span>
                      {!qrCode.is_active && (
                        <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                          Inactive
                        </span>
                      )}
                      {expired && (
                        <span className="px-2 py-1 bg-orange-100 text-orange-700 text-xs font-medium rounded-full flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Expired
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-900 mb-2 truncate">
                      {getContentPreview(qrCode.qr_type, qrCode.content)}
                    </p>

                    {qrCode.tags && qrCode.tags.length > 0 && (
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        {qrCode.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-slate-200 text-slate-700 text-xs rounded-full flex items-center gap-1"
                          >
                            <Tag className="w-3 h-3" />
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(qrCode.created_at).toLocaleDateString()}
                      </span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {qrCode.clickCount || 0} clicks
                      </span>
                      {qrCode.expires_at && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Expires: {new Date(qrCode.expires_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={qrCode.is_active}
                        onChange={() => toggleActive(qrCode.id, qrCode.is_active)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                    </label>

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
            );
          })}
        </div>
      )}
    </div>
  );
}
