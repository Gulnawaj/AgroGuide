import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  Image as ImageIcon,
  CheckCircle,
  AlertTriangle,
  X,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  Leaf,
  FlaskConical,
  ShieldAlert,
  ClipboardList,
  Languages,
} from 'lucide-react';
import { scanCrop } from '../lib/api';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const UI_LABELS = {
  en: {
    resultsTitle: 'Diagnostic Results',
    confidenceLabel: 'Confidence Score',
    cropNameLabel: 'Detected Crop Name',
    diseaseLabel: 'Disease / Condition',
    symptomsLabel: 'Observed Symptoms',
    organicLabelHealthy: 'Organic Care Tips',
    organicLabelDiseased: 'Organic Cure',
    chemicalLabel: 'Chemical Treatment',
    preventiveLabel: 'Preventive Measures',
    scanIdLabel: 'Scan ID',
    viewImageLabel: 'View Saved Image',
    scanAnotherLabel: 'Scan another crop',
    analyzingLabel: 'Analyzing Plant...',
  },
  hi: {
    resultsTitle: 'जांच परिणाम',
    confidenceLabel: 'विश्वसनीयता',
    cropNameLabel: 'फसल का नाम',
    diseaseLabel: 'रोग / स्थिति',
    symptomsLabel: 'लक्षण',
    organicLabelHealthy: 'जैविक देखभाल सुझाव',
    organicLabelDiseased: 'जैविक उपचार',
    chemicalLabel: 'रासायनिक उपचार',
    preventiveLabel: 'बचाव के उपाय',
    scanIdLabel: 'स्कैन आईडी',
    viewImageLabel: 'सहेजी गई छवि देखें',
    scanAnotherLabel: 'दूसरी फसल स्कैन करें',
    analyzingLabel: 'फसल की जांच हो रही है...',
  },
};

export default function ImageUploader() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [language, setLanguage] = useState('en'); // 'en' | 'hi'

  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const validateAndSetFile = (file) => {
    setErrorMessage(null);
    setScanResult(null);

    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setErrorMessage('Invalid file format. Please upload a JPEG, PNG, or WEBP image.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage('Image size exceeds 5MB. Please upload an image smaller than 5MB.');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setScanResult(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleScan = async () => {
    if (!selectedFile) return;

    setIsScanning(true);
    setErrorMessage(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await scanCrop(formData);
      const data = response?.data?.data || response?.data || {};

      const cropName = data.cropName || data.crop || 'Unidentified Crop';
      const status = data.status || 'Healthy';
      const confidence = data.confidence || '—';
      const diseaseName =
        data.diseaseName || data.disease || (status === 'Healthy' ? 'None (Healthy Crop)' : 'Unknown');
      const symptoms = data.symptoms || data.reason || 'No visible symptoms noted.';
      const organicCure =
        data.organicCure || data.solution || 'Follow standard organic soil and foliage care.';
      const chemicalCure = data.chemicalCure || 'Not required';
      const preventiveMeasures = Array.isArray(data.preventiveMeasures)
        ? data.preventiveMeasures
        : [];

      setScanResult({
        id: data.id,
        imageUrl: data.imageUrl,
        engineLabel: data.engineLabel || null,
        processingTimeMs: data.processingTimeMs,
        cropName,
        status,
        confidence,
        diseaseName,
        symptoms,
        organicCure,
        chemicalCure,
        preventiveMeasures,
        hindi: data.hindi || null,
      });
    } catch (err) {
      console.error('Scan crop error:', err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Crop diagnosis failed. Please check your connection or upload a clearer photo.';
      setErrorMessage(msg);
    } finally {
      setIsScanning(false);
    }
  };

  const isHealthy = scanResult?.status?.toLowerCase() === 'healthy';
  const isNotCrop = scanResult?.status?.toLowerCase() === 'not a crop';
  const labels = UI_LABELS[language];

  // Resolve active language display values instantly with zero extra API calls
  const displayData = scanResult
    ? language === 'hi' && scanResult.hindi
      ? {
          cropName: scanResult.hindi.cropName || scanResult.cropName,
          status: scanResult.hindi.status || scanResult.status,
          diseaseName: scanResult.hindi.diseaseName || scanResult.diseaseName,
          symptoms: scanResult.hindi.symptoms || scanResult.symptoms,
          organicCure: scanResult.hindi.organicCure || scanResult.organicCure,
          chemicalCure: scanResult.hindi.chemicalCure || scanResult.chemicalCure,
          preventiveMeasures:
            Array.isArray(scanResult.hindi.preventiveMeasures) &&
            scanResult.hindi.preventiveMeasures.length > 0
              ? scanResult.hindi.preventiveMeasures
              : scanResult.preventiveMeasures,
        }
      : {
          cropName: scanResult.cropName,
          status: scanResult.status,
          diseaseName: scanResult.diseaseName,
          symptoms: scanResult.symptoms,
          organicCure: scanResult.organicCure,
          chemicalCure: scanResult.chemicalCure,
          preventiveMeasures: scanResult.preventiveMeasures,
        }
    : null;

  const LanguageToggle = ({ dark = false }) => (
    <div
      className={`inline-flex items-center p-1 rounded-full border ${
        dark
          ? 'bg-black/25 border-white/25'
          : 'bg-gray-100 border-gray-200'
      }`}
      role="group"
      aria-label="Language toggle"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
          language === 'en'
            ? dark
              ? 'bg-white text-gray-900 shadow-sm'
              : 'bg-green-700 text-white shadow-sm'
            : dark
            ? 'text-white/85 hover:text-white'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
          language === 'hi'
            ? dark
              ? 'bg-white text-gray-900 shadow-sm'
              : 'bg-green-700 text-white shadow-sm'
            : dark
            ? 'text-white/85 hover:text-white'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        हिंदी
      </button>
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Pre-scan Language Preference Bar */}
      <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-600 font-medium">
          <Languages className="w-4 h-4 text-green-700" />
          <span>{language === 'hi' ? 'परिणाम भाषा चुनें:' : 'Report Language:'}</span>
        </div>
        <LanguageToggle />
      </div>

      {/* Upload Box */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-md border border-gray-100">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {!previewUrl ? (
          /* Drag and Drop Zone */
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-green-600 bg-green-50/80 scale-[1.01]'
                : 'border-gray-300 hover:border-green-500 hover:bg-gray-50/50'
            }`}
          >
            <div className="mx-auto w-16 h-16 bg-green-50 text-green-700 rounded-full flex items-center justify-center mb-4">
              <UploadCloud className="w-8 h-8" />
            </div>
            <h3 className="text-base font-semibold text-gray-800 mb-1">
              {language === 'hi' ? (
                <>
                  फसल की फोटो यहाँ खींचें और छोड़ें, या <span className="text-green-600 underline">चुनें</span>
                </>
              ) : (
                <>
                  Drag and drop your crop photo here, or <span className="text-green-600 underline">browse</span>
                </>
              )}
            </h3>
            <p className="text-xs text-gray-500 mb-3">
              {language === 'hi'
                ? 'JPEG, PNG, या WEBP समर्थित (अधिकतम 5MB)'
                : 'Supports JPEG, PNG, or WEBP (Max 5MB)'}
            </p>
            <div className="inline-flex items-center space-x-1.5 text-xs text-green-800 bg-green-100/60 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-green-600" />
              <span>AI Computer Vision Engine</span>
            </div>
          </div>
        ) : (
          /* Image Preview and Scan Action */
          <div className="space-y-5">
            <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50 max-h-[380px] flex items-center justify-center">
              <img
                src={previewUrl}
                alt="Selected crop preview"
                className="max-h-[380px] w-auto object-contain mx-auto"
              />
              <button
                type="button"
                onClick={handleReset}
                disabled={isScanning}
                className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors shadow-md"
                title="Remove image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="text-xs text-gray-500 flex items-center space-x-2">
                <ImageIcon className="w-4 h-4 text-green-600" />
                <span className="truncate max-w-[220px] font-medium text-gray-700">
                  {selectedFile?.name}
                </span>
                <span>({(selectedFile?.size / (1024 * 1024)).toFixed(2)} MB)</span>
              </div>

              <div className="flex items-center space-x-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isScanning}
                  className="flex-1 sm:flex-none px-4 py-2.5 border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-sm font-medium transition-colors"
                >
                  {language === 'hi' ? 'फोटो बदलें' : 'Change Photo'}
                </button>
                <button
                  type="button"
                  onClick={handleScan}
                  disabled={isScanning}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center space-x-2 px-6 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg text-sm font-semibold shadow-md transition-all"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>{labels.analyzingLabel}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>{language === 'hi' ? 'फसल स्कैन करें' : 'Scan Crop Now'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMessage && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start space-x-2 text-xs text-red-700">
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* Results Card */}
      {scanResult && displayData && (
        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden animate-fadeIn">
          {/* Header Banner with Language Toggle */}
          <div
            className={`px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-white ${
              isHealthy
                ? 'bg-gradient-to-r from-green-700 to-emerald-600'
                : isNotCrop
                ? 'bg-gradient-to-r from-amber-600 to-orange-600'
                : 'bg-gradient-to-r from-rose-700 to-red-600'
            }`}
          >
            <div className="flex items-center space-x-2.5">
              {isHealthy ? (
                <CheckCircle className="w-6 h-6 text-green-200" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-red-100" />
              )}
              <div>
                <h3 className="text-lg font-bold">{labels.resultsTitle}</h3>
                {scanResult.confidence && (
                  <p className="text-xs text-white/85">
                    {labels.confidenceLabel}: {scanResult.confidence}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <LanguageToggle dark={true} />
              <span
                className={`inline-flex items-center px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm ${
                  isHealthy
                    ? 'bg-green-100 text-green-800'
                    : isNotCrop
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {displayData.status}
              </span>
            </div>
          </div>

          <div className="p-6 space-y-5">
            {/* Detected Crop Name & Disease Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-gray-100">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {labels.cropNameLabel}
                </span>
                <p className="text-xl font-extrabold text-gray-900 mt-1">
                  {displayData.cropName}
                </p>
              </div>

              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {labels.diseaseLabel}
                </span>
                <p
                  className={`text-xl font-extrabold mt-1 ${
                    isHealthy ? 'text-green-700' : isNotCrop ? 'text-amber-700' : 'text-red-600'
                  }`}
                >
                  {displayData.diseaseName}
                </p>
              </div>
            </div>

            {/* Observed Symptoms */}
            <div>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                <ShieldAlert className="w-4 h-4 text-gray-500" />
                <span>{labels.symptomsLabel}</span>
              </h4>
              <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                {displayData.symptoms}
              </p>
            </div>

            {/* Organic Cure & Chemical Cure Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-green-50/70 p-4 rounded-xl border border-green-200">
                <h4 className="text-xs font-bold text-green-800 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                  <Leaf className="w-4 h-4 text-green-600" />
                  <span>
                    {isHealthy ? labels.organicLabelHealthy : labels.organicLabelDiseased}
                  </span>
                </h4>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {displayData.organicCure}
                </p>
              </div>

              <div className="bg-blue-50/60 p-4 rounded-xl border border-blue-200">
                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                  <FlaskConical className="w-4 h-4 text-blue-600" />
                  <span>{labels.chemicalLabel}</span>
                </h4>
                <p className="text-sm text-gray-700 leading-relaxed">
                  {displayData.chemicalCure}
                </p>
              </div>
            </div>

            {/* Preventive Measures */}
            {displayData.preventiveMeasures.length > 0 && (
              <div className="bg-amber-50/60 p-4 rounded-xl border border-amber-200">
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                  <ClipboardList className="w-4 h-4 text-amber-700" />
                  <span>{labels.preventiveLabel}</span>
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                  {displayData.preventiveMeasures.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Saved Scan Metadata & Reset */}
            <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
              <div className="flex flex-wrap items-center gap-3">
                {scanResult.engineLabel && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-green-50 text-green-800 border border-green-200">
                    {scanResult.engineLabel}
                  </span>
                )}
                {scanResult.id && (
                  <span>
                    {labels.scanIdLabel}: #{scanResult.id}
                  </span>
                )}
                {scanResult.imageUrl && (
                  <a
                    href={scanResult.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-green-700 hover:underline font-medium"
                  >
                    {labels.viewImageLabel}
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="text-green-700 hover:text-green-800 font-semibold underline"
              >
                {labels.scanAnotherLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
