import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';

export default function BarcodeScanner({ onScan, onClose }) {
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);
  const scannerRef = useRef(null);
  const html5QrRef = useRef(null);

  useEffect(() => {
    let scanner = null;

    async function startScanner() {
      const { Html5Qrcode } = await import('html5-qrcode');
      scanner = new Html5Qrcode('qr-reader');
      html5QrRef.current = scanner;

      try {
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 150 }, aspectRatio: 1.5 },
          (decodedText) => {
            onScan(decodedText);
          },
          () => {}
        );
        setStarted(true);
      } catch (err) {
        setError('Kamera nuk u hap. Sigurohu që ke dhënë leje për kamera.');
      }
    }

    startScanner();

    return () => {
      if (html5QrRef.current) {
        html5QrRef.current.stop().catch(() => {});
      }
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="relative">
        <div id="qr-reader" ref={scannerRef} className="rounded-xl overflow-hidden w-full" style={{ minHeight: '200px' }} />
        {!started && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-900 rounded-xl">
            <div className="text-center">
              <div className="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-slate-400 text-sm">Duke hapur kamerën...</p>
            </div>
          </div>
        )}
      </div>
      {error && (
        <div className="bg-red-900/30 border border-red-700 rounded-lg p-3 text-red-300 text-sm">{error}</div>
      )}
      <p className="text-slate-400 text-xs text-center">Vendos barkodin brenda kornizës</p>
      <button onClick={onClose} className="btn-secondary w-full justify-center">
        <X size={14} /> Mbyll Kamerën
      </button>
    </div>
  );
}
