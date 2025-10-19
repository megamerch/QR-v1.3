import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Download, Share2, Copy, Check, Palette, Image as ImageIcon, Zap, Plus, List, Upload, LogIn, LogOut, User, BarChart3, Printer } from 'lucide-react';
import { QRTypeSelector } from './components/QRTypeSelector';
import { QRForm } from './components/QRForm';
import { AdvancedAnalytics } from './components/AdvancedAnalytics';
import { EnhancedQRCodesList } from './components/EnhancedQRCodesList';
import { BulkGenerate } from './components/BulkGenerate';
import { DownloadOptions } from './components/DownloadOptions';
import { AuthModal } from './components/AuthModal';
import { useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';
import { generateQRContent, generateShortCode, isFormValid } from './utils/qrHelpers';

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
  tags?: string[];
  expires_at?: string;
  is_active: boolean;
}

function AppEnhanced() {
  const { user, signOut, loading } = useAuth();
  const [qrType, setQrType] = useState('url');
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [color, setColor] = useState('#000000');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [size, setSize] = useState(300);
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [savedQRCode, setSavedQRCode] = useState<{ id: string; short_code: string } | null>(null);
  const [enableTracking, setEnableTracking] = useState(true);
  const [editingQRCode, setEditingQRCode] = useState<QRCodeData | null>(null);
  const [refreshList, setRefreshList] = useState(0);
  const [showList, setShowList] = useState(true);
  const [showBulk, setShowBulk] = useState(false);
  const [title, setTitle] = useState('');
  const [tags, setTags] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [borderWidth, setBorderWidth] = useState(0);
  const [borderColor, setBorderColor] = useState('#000000');

  useEffect(() => {
    if (user && isFormValid(qrType, formData)) {
      generateQRCode();
    } else {
      setQrCodeUrl('');
      setSavedQRCode(null);
    }
  }, [qrType, formData, color, bgColor, size, errorLevel, enableTracking, user, logoUrl, borderWidth, borderColor]);

  const addLogoAndBorder = async (qrDataUrl: string, logo: string, border: number, borderCol: string, qrSize: number): Promise<string> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;

      const totalSize = qrSize + (border * 2);
      canvas.width = totalSize;
      canvas.height = totalSize;

      const qrImage = new Image();
      qrImage.onload = () => {
        if (border > 0) {
          ctx.fillStyle = borderCol;
          ctx.fillRect(0, 0, totalSize, totalSize);
        }

        ctx.drawImage(qrImage, border, border, qrSize, qrSize);

        if (logo) {
          const logoImage = new Image();
          logoImage.crossOrigin = 'anonymous';
          logoImage.onload = () => {
            const logoSize = qrSize * 0.2;
            const logoX = border + (qrSize - logoSize) / 2;
            const logoY = border + (qrSize - logoSize) / 2;

            ctx.fillStyle = 'white';
            ctx.fillRect(logoX - 5, logoY - 5, logoSize + 10, logoSize + 10);

            ctx.drawImage(logoImage, logoX, logoY, logoSize, logoSize);
            resolve(canvas.toDataURL('image/png'));
          };
          logoImage.onerror = () => {
            resolve(canvas.toDataURL('image/png'));
          };
          logoImage.src = logo;
        } else {
          resolve(canvas.toDataURL('image/png'));
        }
      };
      qrImage.src = qrDataUrl;
    });
  };

  const generateQRCode = async () => {
    if (!isFormValid(qrType, formData) || !user) return;

    try {
      const content = generateQRContent(qrType, formData);

      let qrContent = content;
      let qrId = null;
      let shortCode = null;

      if (enableTracking) {
        if (editingQRCode) {
          const updateData: any = {
            qr_type: qrType,
            content: formData,
            color,
            bg_color: bgColor,
            size,
            error_level: errorLevel,
            title: title || null,
            tags: tags ? tags.split(',').map(t => t.trim()).filter(t => t) : [],
            expires_at: expiresAt || null,
            user_id: user.id,
          };

          const { data, error } = await supabase
            .from('qr_codes')
            .update(updateData)
            .eq('id', editingQRCode.id)
            .select()
            .maybeSingle();

          if (error) {
            console.error('Error updating QR code:', error);
          } else if (data) {
            qrId = data.id;
            shortCode = data.short_code;
            setSavedQRCode({ id: qrId, short_code: shortCode });
            handleSave();
          }
        } else {
          shortCode = generateShortCode();

          const insertData: any = {
            short_code: shortCode,
            qr_type: qrType,
            content: formData,
            color,
            bg_color: bgColor,
            size,
            error_level: errorLevel,
            title: title || null,
            tags: tags ? tags.split(',').map(t => t.trim()).filter(t => t) : [],
            expires_at: expiresAt || null,
            is_active: true,
            user_id: user.id,
          };

          const { data, error } = await supabase
            .from('qr_codes')
            .insert(insertData)
            .select()
            .maybeSingle();

          if (error) {
            console.error('Error saving QR code:', error);
          } else if (data) {
            qrId = data.id;
            setSavedQRCode({ id: qrId, short_code: shortCode });
            handleSave();
          }
        }
      } else {
        setSavedQRCode(null);
      }

      let url = await QRCode.toDataURL(qrContent, {
        width: size,
        margin: 2,
        color: {
          dark: color,
          light: bgColor,
        },
        errorCorrectionLevel: errorLevel,
      });

      if (logoUrl || borderWidth > 0) {
        url = await addLogoAndBorder(url, logoUrl, borderWidth, borderColor, size);
      }

      setQrCodeUrl(url);
    } catch (err) {
      console.error('Error generating QR code:', err);
    }
  };

  const downloadQRCode = () => {
    if (!qrCodeUrl) return;

    const link = document.createElement('a');
    link.download = `qrcode-${savedQRCode?.short_code || 'download'}.png`;
    link.href = qrCodeUrl;
    link.click();
  };

  const printQRCode = () => {
    if (!qrCodeUrl) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print QR Code</title>
          <style>
            @media print {
              body {
                margin: 0;
                padding: 0;
                display: flex;
                justify-content: center;
                align-items: center;
                min-height: 100vh;
              }
              img {
                max-width: 100%;
                height: auto;
              }
              @page {
                margin: 10mm;
              }
            }
            body {
              margin: 0;
              padding: 20px;
              display: flex;
              flex-direction: column;
              justify-content: center;
              align-items: center;
              min-height: 100vh;
            }
            img {
              max-width: 100%;
              height: auto;
            }
            .no-print {
              margin-top: 20px;
            }
            @media print {
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          <img src="${qrCodeUrl}" alt="QR Code" />
          <div class="no-print">
            <button onclick="window.print()" style="padding: 10px 20px; font-size: 16px; cursor: pointer;">Print</button>
            <button onclick="window.close()" style="padding: 10px 20px; font-size: 16px; cursor: pointer; margin-left: 10px;">Close</button>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const copyToClipboard = async () => {
    if (!qrCodeUrl) return;

    try {
      const response = await fetch(qrCodeUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const shareQRCode = async () => {
    if (!qrCodeUrl || !navigator.share) return;

    try {
      const response = await fetch(qrCodeUrl);
      const blob = await response.blob();
      const file = new File([blob], `qrcode-${savedQRCode?.short_code || 'download'}.png`, { type: 'image/png' });

      await navigator.share({
        files: [file],
        title: title || 'QR Code',
        text: 'Check out this QR code!',
      });
    } catch (err) {
      console.error('Error sharing:', err);
    }
  };

  const handleTypeChange = (typeId: string) => {
    setQrType(typeId);
    setFormData({});
    setSavedQRCode(null);
    setEditingQRCode(null);
  };

  const handleEdit = (qrCode: QRCodeData) => {
    setEditingQRCode(qrCode);
    setQrType(qrCode.qr_type);
    setFormData(qrCode.content);
    setColor(qrCode.color);
    setBgColor(qrCode.bg_color);
    setSize(qrCode.size);
    setErrorLevel(qrCode.error_level as 'L' | 'M' | 'Q' | 'H');
    setTitle(qrCode.title || '');
    setTags(qrCode.tags?.join(', ') || '');
    setExpiresAt(qrCode.expires_at ? qrCode.expires_at.split('T')[0] : '');
    setSavedQRCode({ id: qrCode.id, short_code: qrCode.short_code });
    setEnableTracking(true);
    setShowBulk(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNewQRCode = () => {
    setEditingQRCode(null);
    setQrType('url');
    setFormData({});
    setQrCodeUrl('');
    setSavedQRCode(null);
    setColor('#000000');
    setBgColor('#ffffff');
    setSize(300);
    setErrorLevel('M');
    setTitle('');
    setTags('');
    setExpiresAt('');
    setEnableTracking(true);
    setShowBulk(false);
    setLogoUrl('');
    setBorderWidth(0);
    setBorderColor('#000000');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = () => {
    setRefreshList(prev => prev + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <img
              src="https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300"
              alt="Mega Merch Branding"
              className="h-20 w-auto mx-auto mb-6"
            />
            <h1 className="text-5xl font-bold text-slate-900 mb-4">
              QR Code Generator Pro
            </h1>
            <p className="text-slate-600 text-lg">
              Create, track, and manage professional QR codes with advanced analytics
            </p>
          </div>
          <AuthModal isOpen={true} onClose={() => {}} />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="flex">
        {/* Left Sidebar Navigation */}
        <div className="w-72 min-h-screen bg-white border-r border-slate-200 shadow-lg">
          <div className="p-6 border-b border-slate-200">
            <img
              src="https://megamerchbranding.co.uk/cdn/shop/files/Mega_Merch_Branding_Logo.png?v=1731922319&width=300"
              alt="Mega Merch Branding"
              className="h-12 w-auto mb-4"
            />
            <h2 className="text-xl font-bold text-slate-900">QR Code Pro</h2>
          </div>

          <div className="p-4 space-y-2">
            <button
              onClick={handleNewQRCode}
              className="w-full flex items-center gap-3 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-md hover:shadow-lg"
            >
              <Plus className="w-5 h-5" />
              New QR Code
            </button>

            <button
              onClick={() => { setShowList(!showList); setShowBulk(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-medium"
            >
              <List className="w-5 h-5" />
              {showList ? 'Hide' : 'Show'} List
            </button>

            <button
              onClick={() => { setShowBulk(!showBulk); setShowList(false); }}
              className="w-full flex items-center gap-3 px-4 py-3 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors font-medium"
            >
              <Upload className="w-5 h-5" />
              Bulk Generate
            </button>
          </div>

          <div className="absolute bottom-0 w-72 p-4 border-t border-slate-200 bg-white">
            <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-lg mb-2">
              <User className="w-4 h-4 text-slate-600" />
              <span className="text-sm text-slate-700 truncate">{user.email}</span>
            </div>
            <button
              onClick={() => signOut()}
              className="w-full flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <div className="container mx-auto px-8 py-8 max-w-6xl">
            <div className="mb-8">
              <h1 className="text-4xl font-bold text-slate-900 mb-2">
                QR Code Generator Pro
              </h1>
              <p className="text-slate-600 text-lg">
                Create, track, and manage professional QR codes with advanced analytics
              </p>
            </div>

        {showList && (
          <div className="mb-8">
            <EnhancedQRCodesList onEdit={handleEdit} refreshTrigger={refreshList} />
          </div>
        )}

        {showBulk && (
          <div className="mb-8">
            <BulkGenerate onComplete={handleSave} />
          </div>
        )}

        {editingQRCode && (
          <div className="mb-6 p-4 bg-amber-50 border-2 border-amber-300 rounded-xl">
            <p className="text-amber-900 font-medium">
              Editing QR Code: {editingQRCode.short_code}
            </p>
          </div>
        )}

        {!showBulk && (
          <>
            <div className="mb-8">
              <QRTypeSelector selectedType={qrType} onTypeChange={handleTypeChange} />
            </div>

            <div className="grid lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
                <h2 className="text-2xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
                  <ImageIcon className="w-6 h-6 text-blue-600" />
                  Content & Settings
                </h2>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Give your QR code a name"
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <QRForm qrType={qrType} formData={formData} onFormChange={setFormData} />

                  <button
                    onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    {showAdvancedOptions ? 'Hide' : 'Show'} Advanced Options
                  </button>

                  {showAdvancedOptions && (
                    <div className="space-y-4 p-4 bg-slate-50 rounded-lg">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Tags (comma separated)
                        </label>
                        <input
                          type="text"
                          value={tags}
                          onChange={(e) => setTags(e.target.value)}
                          placeholder="marketing, campaign, social"
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Expiration Date (Optional)
                        </label>
                        <input
                          type="date"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                          min={new Date().toISOString().split('T')[0]}
                          className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-6 border-t border-slate-200 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Logo URL (Optional)
                      </label>
                      <input
                        type="text"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        placeholder="https://example.com/logo.png"
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                      />
                      <p className="text-xs text-slate-500 mt-1">
                        Add a logo to the center of your QR code
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Border Width: {borderWidth}px
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="50"
                          value={borderWidth}
                          onChange={(e) => setBorderWidth(Number(e.target.value))}
                          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Border Color
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="color"
                            value={borderColor}
                            onChange={(e) => setBorderColor(e.target.value)}
                            className="w-12 h-12 rounded-lg cursor-pointer border-2 border-slate-300"
                          />
                          <input
                            type="text"
                            value={borderColor}
                            onChange={(e) => setBorderColor(e.target.value)}
                            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-4">
                      <input
                        type="checkbox"
                        id="enableTracking"
                        checked={enableTracking}
                        onChange={(e) => setEnableTracking(e.target.checked)}
                        className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <label htmlFor="enableTracking" className="text-sm font-medium text-slate-700 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-amber-500" />
                        Enable Click Tracking & Analytics
                      </label>
                    </div>
                    <p className="text-xs text-slate-600 ml-8">
                      Track scans and view detailed analytics in real-time
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        QR Color
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={color}
                          onChange={(e) => setColor(e.target.value)}
                          className="w-12 h-12 rounded-lg cursor-pointer border-2 border-slate-300"
                        />
                        <input
                          type="text"
                          value={color}
                          onChange={(e) => setColor(e.target.value)}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Background
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="color"
                          value={bgColor}
                          onChange={(e) => setBgColor(e.target.value)}
                          className="w-12 h-12 rounded-lg cursor-pointer border-2 border-slate-300"
                        />
                        <input
                          type="text"
                          value={bgColor}
                          onChange={(e) => setBgColor(e.target.value)}
                          className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Size: {size}px
                    </label>
                    <input
                      type="range"
                      min="200"
                      max="600"
                      value={size}
                      onChange={(e) => setSize(Number(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Error Correction
                    </label>
                    <select
                      value={errorLevel}
                      onChange={(e) => setErrorLevel(e.target.value as 'L' | 'M' | 'Q' | 'H')}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="L">Low (7%)</option>
                      <option value="M">Medium (15%)</option>
                      <option value="Q">Quartile (25%)</option>
                      <option value="H">High (30%)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
                  <h2 className="text-2xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
                    <Palette className="w-6 h-6 text-blue-600" />
                    Preview
                  </h2>

                  <div className="flex flex-col items-center">
                    {qrCodeUrl ? (
                      <>
                        <div className="bg-slate-50 rounded-xl p-8 mb-6 border-2 border-slate-200">
                          <img
                            src={qrCodeUrl}
                            alt="QR Code"
                            className="rounded-lg shadow-lg"
                            style={{ width: size + (borderWidth * 2), height: size + (borderWidth * 2) }}
                          />
                        </div>

                        <div className="flex flex-wrap gap-3 justify-center w-full">
                          <button
                            onClick={downloadQRCode}
                            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-lg hover:shadow-xl"
                          >
                            <Download className="w-5 h-5" />
                            Download
                          </button>

                          <button
                            onClick={printQRCode}
                            className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-lg hover:shadow-xl"
                          >
                            <Printer className="w-5 h-5" />
                            Print
                          </button>

                          <button
                            onClick={copyToClipboard}
                            className="flex items-center gap-2 px-6 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium shadow-lg hover:shadow-xl"
                          >
                            {copied ? (
                              <>
                                <Check className="w-5 h-5" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-5 h-5" />
                                Copy
                              </>
                            )}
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
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-96 text-center">
                        <div className="w-32 h-32 bg-slate-100 rounded-2xl flex items-center justify-center mb-6">
                          <ImageIcon className="w-16 h-16 text-slate-400" />
                        </div>
                        <p className="text-slate-500 text-lg">
                          Fill in the form to generate your QR code
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {qrCodeUrl && savedQRCode && (
                  <DownloadOptions
                    content={generateQRContent(qrType, formData)}
                    color={color}
                    bgColor={bgColor}
                    size={size}
                    errorLevel={errorLevel}
                    shortCode={savedQRCode.short_code}
                  />
                )}
              </div>
            </div>

            {savedQRCode && enableTracking && (
              <AdvancedAnalytics qrCodeId={savedQRCode.id} shortCode={savedQRCode.short_code} />
            )}
          </>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AppEnhanced;
