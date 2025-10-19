import { useState } from 'react';
import { Download, FileImage, FileCode } from 'lucide-react';
import QRCode from 'qrcode';

interface DownloadOptionsProps {
  content: string;
  color: string;
  bgColor: string;
  size: number;
  errorLevel: 'L' | 'M' | 'Q' | 'H';
  shortCode?: string;
}

export function DownloadOptions({ content, color, bgColor, size, errorLevel, shortCode }: DownloadOptionsProps) {
  const [selectedFormat, setSelectedFormat] = useState<'png' | 'svg'>('png');
  const [selectedSize, setSelectedSize] = useState(size);

  const handleDownload = async () => {
    try {
      if (selectedFormat === 'png') {
        const url = await QRCode.toDataURL(content, {
          width: selectedSize,
          margin: 2,
          color: { dark: color, light: bgColor },
          errorCorrectionLevel: errorLevel,
        });

        const link = document.createElement('a');
        link.download = `qrcode-${shortCode || 'download'}.png`;
        link.href = url;
        link.click();
      } else if (selectedFormat === 'svg') {
        const svgString = await QRCode.toString(content, {
          type: 'svg',
          width: selectedSize,
          margin: 2,
          color: { dark: color, light: bgColor },
          errorCorrectionLevel: errorLevel,
        });

        const blob = new Blob([svgString], { type: 'image/svg+xml' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `qrcode-${shortCode || 'download'}.svg`;
        link.href = url;
        link.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Error downloading QR code:', error);
    }
  };

  return (
    <div className="bg-slate-50 rounded-xl p-6 border border-slate-200">
      <h4 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
        <Download className="w-5 h-5 text-blue-600" />
        Download Options
      </h4>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Format</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setSelectedFormat('png')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                selectedFormat === 'png'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <FileImage className="w-4 h-4" />
              <span className="text-sm font-medium">PNG</span>
            </button>
            <button
              onClick={() => setSelectedFormat('svg')}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                selectedFormat === 'svg'
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <FileCode className="w-4 h-4" />
              <span className="text-sm font-medium">SVG</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Size: {selectedSize}px
          </label>
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(Number(e.target.value))}
            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={200}>Small (200px)</option>
            <option value={300}>Medium (300px)</option>
            <option value={500}>Large (500px)</option>
            <option value={800}>Extra Large (800px)</option>
            <option value={1000}>Print Quality (1000px)</option>
          </select>
        </div>

        <button
          onClick={handleDownload}
          className="w-full py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
        >
          <Download className="w-5 h-5" />
          Download {selectedFormat.toUpperCase()}
        </button>
      </div>
    </div>
  );
}
