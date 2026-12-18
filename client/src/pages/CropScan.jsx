import React from 'react';
import ImageUploader from '../components/ImageUploader';
import { ShieldCheck, Camera, Sparkles, CheckCircle2 } from 'lucide-react';

export default function CropScan() {
  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Page Title & Subtitle */}
        <div className="text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center space-x-2 bg-green-100 text-green-800 px-3.5 py-1 rounded-full text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5 text-green-700" />
            <span>AI Pathology Diagnostics</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
            CropScan - AI Crop Disease Detection
          </h1>

          <p className="text-base text-gray-600 mt-2 leading-relaxed">
            Upload or capture clear photos of affected leaves or crops. Our AI Computer Vision Engine identifies crops and diseases, assesses symptoms, and provides organic and chemical remedies.
          </p>
        </div>

        {/* Image Uploader Component */}
        <ImageUploader />

        {/* Photography Best Practices Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-gray-200 shadow-sm">
          <div className="flex items-center space-x-2 mb-4 text-green-800">
            <Camera className="w-5 h-5 text-green-600" />
            <h3 className="text-base font-bold text-gray-900">
              Tips for Accurate AI Pathology Scanning
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-600">
            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-gray-800">
                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                <span>Good Natural Lighting</span>
              </div>
              <p>Take pictures in daylight. Avoid heavy shadows or harsh direct flash reflections.</p>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-gray-800">
                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                <span>Focus on Affected Areas</span>
              </div>
              <p>Position the camera close to lesions, fungal spots, or discoloration on leaf margins.</p>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 space-y-1">
              <div className="flex items-center space-x-1.5 font-semibold text-gray-800">
                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                <span>Keep Background Clear</span>
              </div>
              <p>Rest the leaf on a neutral surface or palm so the AI model isolates the foliage clearly.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
