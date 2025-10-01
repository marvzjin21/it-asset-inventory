'use client';

import { useState, useRef } from 'react';

interface AccountabilityFormProps {
  formType: 'assignment' | 'return';
  assetId: string;
  assetTag: string;
  assetName: string;
  userId?: string;
  userName?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function AccountabilityFormComponent({
  formType,
  assetId,
  assetTag,
  assetName,
  userId,
  userName,
  onSuccess,
  onCancel,
}: AccountabilityFormProps) {
  const [acknowledgment, setAcknowledgment] = useState('');
  const [signature, setSignature] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDrawing(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSignature('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!acknowledgment.trim()) {
      setError('Please provide acknowledgment statement');
      return;
    }

    // Capture signature if drawn
    const canvas = canvasRef.current;
    let signatureData = signature;
    if (canvas) {
      signatureData = canvas.toDataURL('image/png');
    }

    setLoading(true);

    try {
      const response = await fetch('/api/accountability-forms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          formType,
          acknowledgment,
          signature: signatureData || null,
          userId,
          assetId,
        }),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || result.data?.error || 'Failed to submit form');
      }

      // Success
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const defaultAcknowledgment =
    formType === 'assignment'
      ? `I acknowledge receipt of the following asset: ${assetName} (${assetTag}). I agree to use this asset responsibly and return it in good condition when requested or upon separation from the organization.`
      : `I hereby return the asset: ${assetName} (${assetTag}). I confirm that the asset is in the condition noted and all accessories have been returned.`;

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <h2 className="text-2xl font-bold mb-6 text-white">
        {formType === 'assignment' ? 'Asset Assignment' : 'Asset Return'} Accountability Form
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Asset Information */}
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-700">
          <h3 className="text-lg font-semibold mb-3 text-white">Asset Information</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-400">Asset Tag</p>
              <p className="text-white font-medium">{assetTag}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Asset Name</p>
              <p className="text-white font-medium">{assetName}</p>
            </div>
            {userName && (
              <div>
                <p className="text-sm text-gray-400">
                  {formType === 'assignment' ? 'Assigned To' : 'Returned By'}
                </p>
                <p className="text-white font-medium">{userName}</p>
              </div>
            )}
          </div>
        </div>

        {/* Acknowledgment */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Acknowledgment Statement *
          </label>
          <textarea
            value={acknowledgment}
            onChange={(e) => setAcknowledgment(e.target.value)}
            placeholder={defaultAcknowledgment}
            className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows={5}
            required
          />
          <button
            type="button"
            onClick={() => setAcknowledgment(defaultAcknowledgment)}
            className="mt-2 text-sm text-blue-400 hover:text-blue-300"
          >
            Use default statement
          </button>
        </div>

        {/* Digital Signature */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Digital Signature (Optional)
          </label>
          <div className="border border-gray-700 rounded-lg bg-gray-900">
            <canvas
              ref={canvasRef}
              width={600}
              height={200}
              className="w-full cursor-crosshair"
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
            />
          </div>
          <button
            type="button"
            onClick={clearSignature}
            className="mt-2 px-3 py-1 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded"
          >
            Clear Signature
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? 'Submitting...' : 'Submit Form'}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
