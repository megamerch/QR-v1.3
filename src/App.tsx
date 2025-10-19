import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Download, Share2, Copy, Check, Palette, Image as ImageIcon, Zap, Plus, List } from 'lucide-react';
import { QRTypeSelector } from './components/QRTypeSelector';
import { QRForm } from './components/QRForm';
import { Analytics } from './components/Analytics';
import { QRCodesList } from './components/QRCodesList';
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
}

function App() {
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

  useEffect(() => {
    if (isFormValid(qrType, formData)) {
      generateQRCode();
    } else {
      setQrCodeUrl('');
      setSavedQRCode(null);
    }
  }, [qrType, formData, color, bgColor, size, errorLevel, enableTracking]);

  const generateQRCode = async () => {
    if (!isFormValid(qrType, formData)) return;

    try {
      const content = generateQRContent(qrType, formData);

      let qrContent = content;
      let qrId = null;
      let shortCode = null;

      if (enableTracking) {
        if (editingQRCode) {
          const { data, error } = await supabase
            .from('qr_codes')
            .update({
              qr_type: qrType,
              content: formData,
              color,
              bg_color: bgColor,
              size,
              error_level: errorLevel
            })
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

          const { data, error } = await supabase
            .from('qr_codes')
            .insert({
              short_code: shortCode,
              qr_type: qrType,
              content: formData,
              color,
              bg_color: bgColor,
              size,
              error_level: errorLevel
            })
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

      const url = await QRCode.toDataURL(qrContent, {
        width: size,
        margin: 2,
        color: {
          dark: color,
          light: bgColor,
        },
        errorCorrectionLevel: errorLevel,
      });

      setQrCodeUrl(url);
    } catch (err) {
      console.error('Error generating QR code:', err);
    }
  };

  const downloadQRCode = () => {
    if (!qrCodeUrl) return;

    const link = document.createElement('a');
    link.download = 'qrcode.png';
    link.href = qrCodeUrl;
    link.click();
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
      const file = new File([blob], 'qrcode.png', { type: 'image/png' });

      await navigator.share({
        files: [file],
        title: 'QR Code',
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
    setSavedQRCode({ id: qrCode.id, short_code: qrCode.short_code });
    setEnableTracking(true);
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
    setEnableTracking(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = () => {
    setRefreshList(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-slate-900 mb-4">
            QR Code Generator
          </h1>
          <p className="text-slate-600 text-lg mb-6">
            Create custom QR codes with real-time analytics and click tracking
          </p>

          <div className="flex justify-center gap-3">
            <button
              onClick={handleNewQRCode}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-lg hover:shadow-xl"
            >
              <Plus className="w-5 h-5" />
              New QR Code
            </button>
            <button
              onClick={() => setShowList(!showList)}
              className="flex items-center gap-2 px-6 py-3 bg-slate-700 text-white rounded-lg hover:bg-slate-800 transition-colors font-medium shadow-lg hover:shadow-xl"
            >
              <List className="w-5 h-5" />
              {showList ? 'Hide' : 'Show'} List
            </button>
          </div>
        </div>

        {showList && (
          <div className="mb-8">
            <QRCodesList onEdit={handleEdit} refreshTrigger={refreshList} />
          </div>
        )}

        {editingQRCode && (
          <div className="mb-6 p-4 bg-amber-50 border-2 border-amber-300 rounded-xl">
            <p className="text-amber-900 font-medium">
              Editing QR Code: {editingQRCode.short_code}
            </p>
          </div>
        )}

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
              <QRForm qrType={qrType} formData={formData} onFormChange={setFormData} />

              <div className="pt-6 border-t border-slate-200">
                <div className="flex items-center gap-3 mb-4">
                  <input
                    type="checkbox"
                    id="enableTracking"
                    checked={enableTracking}
                    onChange={(e) => setEnableTracking(e.target.checked)}
                    className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="enableTracking" className="text-sm font-medium text-slate-700 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    Enable Click Tracking
                  </label>
                </div>
                <p className="text-xs text-slate-600 ml-8">
                  Track scans and view analytics in real-time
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

          <div className="bg-white rounded-2xl shadow-xl p-8 border border-slate-200">
            <h2 className="text-2xl font-semibold text-slate-900 mb-6 flex items-center gap-2">
              <Palette className="w-6 h-6 text-blue-600" />
              Preview & Download
            </h2>

            <div className="flex flex-col items-center">
              {qrCodeUrl ? (
                <>
                  <div className="bg-slate-50 rounded-xl p-8 mb-6 border-2 border-slate-200">
                    <img
                      src={qrCodeUrl}
                      alt="QR Code"
                      className="rounded-lg shadow-lg"
                      style={{ width: size, height: size }}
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
        </div>

        {savedQRCode && enableTracking && (
          <Analytics qrCodeId={savedQRCode.id} shortCode={savedQRCode.short_code} />
        )}
      </div>
    </div>
  );
}

export default App;
