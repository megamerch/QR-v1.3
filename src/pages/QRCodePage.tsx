import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Download, Share2, Eye, Calendar, QrCode as QrCodeIcon } from 'lucide-react';
import QRCode from 'qrcode';

interface QRCodeData {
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
  is_active: boolean;
  expires_at?: string;
}

export function QRCodePage() {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [qrData, setQrData] = useState<QRCodeData | null>(null);
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [clickCount, setClickCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (shortCode) {
      loadQRCode();
    }
  }, [shortCode]);

  const loadQRCode = async () => {
    try {
      const { data: qrCode, error: qrError } = await supabase
        .from('qr_codes')
        .select('*')
        .eq('short_code', shortCode)
        .maybeSingle();

      if (qrError) throw qrError;

      if (!qrCode) {
        setError('QR code not found');
        setLoading(false);
        return;
      }

      if (!qrCode.is_active) {
        setError('This QR code is inactive');
        setLoading(false);
        return;
      }

      if (qrCode.expires_at && new Date(qrCode.expires_at) < new Date()) {
        setError('This QR code has expired');
        setLoading(false);
        return;
      }

      setQrData(qrCode);

      const { count } = await supabase
        .from('qr_clicks')
        .select('*', { count: 'exact', head: true })
        .eq('qr_code_id', qrCode.id);

      setClickCount(count || 0);

      const content = getQRContent(qrCode.qr_type, qrCode.content);
      const url = await QRCode.toDataURL(content, {
        width: qrCode.size,
        margin: 2,
        color: {
          dark: qrCode.color,
          light: qrCode.bg_color,
        },
        errorCorrectionLevel: qrCode.error_level as 'L' | 'M' | 'Q' | 'H',
      });

      setQrImageUrl(url);
    } catch (err: any) {
      console.error('Error loading QR code:', err);
      setError('Failed to load QR code');
    } finally {
      setLoading(false);
    }
  };

  const getQRContent = (qrType: string, content: Record<string, string>) => {
    switch (qrType) {
      case 'url':
        return content.url || '';
      case 'email':
        return `mailto:${content.email}${content.subject ? `?subject=${encodeURIComponent(content.subject)}` : ''}${content.body ? `${content.subject ? '&' : '?'}body=${encodeURIComponent(content.body)}` : ''}`;
      case 'phone':
        return `tel:${content.phone}`;
      case 'sms':
        return `sms:${content.phone}${content.message ? `?body=${encodeURIComponent(content.message)}` : ''}`;
      case 'wifi':
        return `WIFI:T:${content.encryption};S:${content.ssid};P:${content.password};H:${content.hidden === 'true' ? 'true' : 'false'};;`;
      case 'vcard':
        return `BEGIN:VCARD\nVERSION:3.0\nFN:${content.firstName} ${content.lastName}\nTEL:${content.phone}\nEMAIL:${content.email}\nORG:${content.organization}\nURL:${content.website}\nEND:VCARD`;
      case 'text':
        return content.text || '';
      default:
        return '';
    }
  };

  const downloadQRCode = () => {
    if (!qrImageUrl) return;

    const link = document.createElement('a');
    link.download = `qrcode-${shortCode}.png`;
    link.href = qrImageUrl;
    link.click();
  };

  const shareQRCode = async () => {
    if (!qrImageUrl || !navigator.share) return;

    try {
      const response = await fetch(qrImageUrl);
      const blob = await response.blob();
      const file = new File([blob], `qrcode-${shortCode}.png`, { type: 'image/png' });

      await navigator.share({
        files: [file],
        title: qrData?.title || 'QR Code',
        text: `Check out this QR code!`,
      });
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-12 max-w-lg w-full">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-slate-200 rounded w-2/3 mx-auto"></div>
            <div className="h-64 bg-slate-200 rounded"></div>
            <div className="h-12 bg-slate-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !qrData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-12 max-w-lg w-full text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <QrCodeIcon className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-4">Oops!</h1>
          <p className="text-slate-600 text-lg">{error || 'Something went wrong'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 py-12 px-4">
      <div className="container mx-auto max-w-2xl">
        <div className="bg-white rounded-2xl shadow-2xl p-8 md:p-12">
          <div className="text-center mb-8">
            {qrData.title && (
              <h1 className="text-4xl font-bold text-slate-900 mb-2">{qrData.title}</h1>
            )}
            <p className="text-slate-600">Scan or download this QR code</p>
          </div>

          <div className="bg-slate-50 rounded-xl p-8 mb-8 flex justify-center">
            {qrImageUrl && (
              <img
                src={qrImageUrl}
                alt="QR Code"
                className="rounded-lg shadow-lg"
                style={{ width: qrData.size, height: qrData.size }}
              />
            )}
          </div>

          <div className="flex flex-wrap gap-3 justify-center mb-8">
            <button
              onClick={downloadQRCode}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-lg hover:shadow-xl"
            >
              <Download className="w-5 h-5" />
              Download
            </button>

            {navigator.share && (
              <button
                onClick={shareQRCode}
                className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-lg hover:shadow-xl"
              >
                <Share2 className="w-5 h-5" />
                Share
              </button>
            )}
          </div>

          <div className="border-t border-slate-200 pt-6">
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Eye className="w-5 h-5 text-slate-600" />
                  <p className="text-sm font-medium text-slate-700">Total Scans</p>
                </div>
                <p className="text-3xl font-bold text-slate-900">{clickCount}</p>
              </div>

              <div className="bg-slate-50 rounded-lg p-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Calendar className="w-5 h-5 text-slate-600" />
                  <p className="text-sm font-medium text-slate-700">Created</p>
                </div>
                <p className="text-sm font-semibold text-slate-900">
                  {new Date(qrData.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 text-center">
            <p className="text-sm text-slate-500">
              Code: <span className="font-mono font-semibold">{qrData.short_code}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
