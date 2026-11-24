'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Landmark,
  Save,
  AlertCircle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Shield,
  Layers,
  MapPin,
  Camera,
  Upload,
  Trash2,
  Star,
  Image as ImageIcon,
} from 'lucide-react';
import Button from '@/components/ui/Button';
import SiteImage from '@/components/site/SiteImage';

export default function NewHeritageSitePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    tagline: '',
    description: '',
    historicalBackground: '',
    state: '',
    city: '',
    address: '',
    latitude: 27.1751,
    longitude: 78.0421,
    category: 'Mughal Architecture',
    openTime: '06:00',
    closeTime: '18:00',
    weeklyClosingDay: 'None',
    feeIndianAdult: 50,
    feeSaarcBimstec: 540,
    feeForeignerAdult: 1100,
    feeChild: 0,
    feeMausoleumSupplement: 0,
    visitorInstructions:
      'Valid government photo identity card is required at turnstiles.\nChildren below 15 years enter complimentary.\nLarge baggage, camera tripods, and tobacco items are prohibited.',
    websiteUrl: 'https://asi.nic.in',
    isFeatured: false,
    isActive: true,
    imageUrls: '/images/monument-fallback.svg',
    maxPerHour: 1000,
    standardSlotCapacity: 200,
  });

  // Image Upload and Management States
  const [primaryImage, setPrimaryImage] = useState('/images/monument-fallback.svg');
  const [primaryImageMetadata, setPrimaryImageMetadata] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [isUploadingPrimary, setIsUploadingPrimary] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [imageActionSuccess, setImageActionSuccess] = useState('');

  const primaryFileInputRef = useRef(null);
  const galleryFileInputRef = useRef(null);

  const handlePrimaryUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingPrimary(true);
    setUploadError('');
    setImageActionSuccess('');

    try {
      const uploadData = new FormData();
      uploadData.append('file', file);
      uploadData.append('prefix', 'destinations');

      const res = await fetch('/api/admin/sites/upload-image', {
        method: 'POST',
        body: uploadData,
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setPrimaryImage(json.data.url);
        setPrimaryImageMetadata({
          storageKey: json.data.storageKey,
          filename: json.data.filename,
          size: json.data.size,
          mimeType: json.data.mimeType,
          alt: `${formData.name || 'Monument'} primary banner`,
        });
        setImageActionSuccess('Primary destination image uploaded successfully.');
      } else {
        const errorMsg = json.hint ? `${json.message} — ${json.hint}` : (json.message || 'Failed to upload primary image.');
        setUploadError(errorMsg);
      }
    } catch {
      setUploadError('Network communication error during image upload.');
    } finally {
      setIsUploadingPrimary(false);
      if (primaryFileInputRef.current) primaryFileInputRef.current.value = '';
    }
  };

  const handleRemovePrimaryImage = () => {
    setPrimaryImage('/images/monument-fallback.svg');
    setPrimaryImageMetadata(null);
    setImageActionSuccess('Primary image reset to default fallback.');
  };

  const handleGalleryUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploadingGallery(true);
    setUploadError('');
    setImageActionSuccess('');

    let uploadedCount = 0;
    const newItems = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const uploadData = new FormData();
        uploadData.append('file', file);
        uploadData.append('prefix', 'destinations');

        const res = await fetch('/api/admin/sites/upload-image', {
          method: 'POST',
          body: uploadData,
        });

        const json = await res.json();
        if (res.ok && json.success) {
          uploadedCount++;
          newItems.push({
            id: `up-${Date.now()}-${i}`,
            url: json.data.url,
            storageKey: json.data.storageKey,
            filename: json.data.filename,
            size: json.data.size,
            mimeType: json.data.mimeType,
            caption: '',
            alt: `${formData.name || 'Monument'} architectural detail`,
            order: gallery.length + newItems.length,
          });
        } else {
          const errorMsg = json.hint ? `${json.message} — ${json.hint}` : (json.message || 'Failed to upload image.');
          setUploadError(`Failed to upload ${file.name}: ${errorMsg}`);
        }
      } catch {
        setUploadError(`Network error while uploading ${file.name}.`);
      }
    }

    if (newItems.length > 0) {
      setGallery((prev) => [...prev, ...newItems]);
      setImageActionSuccess(`Added ${uploadedCount} image(s) to gallery.`);
    }

    setIsUploadingGallery(false);
    if (galleryFileInputRef.current) galleryFileInputRef.current.value = '';
  };

  const handleDeleteGalleryImage = (index) => {
    setGallery((prev) => {
      const filtered = prev.filter((_, idx) => idx !== index);
      return filtered.map((item, idx) => ({ ...item, order: idx }));
    });
    setImageActionSuccess('Image removed from gallery.');
  };

  const generateSlug = (name) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleNameChange = (e) => {
    const name = e.target.value;
    setFormData((prev) => ({
      ...prev,
      name,
      slug: prev.slug === '' || prev.slug === generateSlug(prev.name) ? generateSlug(name) : prev.slug,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setFormErrors({});

    try {
      const normalizedGallery = gallery.map((item, idx) => ({
        url: item.url.trim(),
        storageKey: item.storageKey || '',
        caption: (item.caption || '').trim(),
        alt: (item.alt || item.caption || `${formData.name} perspective`).trim(),
        order: idx,
        filename: item.filename || '',
        size: item.size || 0,
        mimeType: item.mimeType || '',
      }));

      const allImages = [
        primaryImage.trim(),
        ...normalizedGallery.map((g) => g.url),
      ].filter(Boolean);

      const payload = {
        name: formData.name.trim(),
        slug: formData.slug.trim().toLowerCase(),
        tagline: formData.tagline.trim(),
        description: formData.description.trim(),
        historicalBackground: formData.historicalBackground.trim(),
        state: formData.state.trim(),
        city: formData.city.trim(),
        address: formData.address.trim(),
        latitude: Number(formData.latitude),
        longitude: Number(formData.longitude),
        category: formData.category.trim(),
        openingHours: {
          open: formData.openTime.trim(),
          close: formData.closeTime.trim(),
        },
        weeklyClosingDay: formData.weeklyClosingDay.trim(),
        entryFee: {
          indianAdult: Number(formData.feeIndianAdult),
          saarcBimstec: Number(formData.feeSaarcBimstec),
          foreignerAdult: Number(formData.feeForeignerAdult),
          child: Number(formData.feeChild),
          mausoleumSupplement: Number(formData.feeMausoleumSupplement),
        },
        visitorInstructions: formData.visitorInstructions
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        websiteUrl: formData.websiteUrl.trim(),
        isFeatured: formData.isFeatured,
        isActive: formData.isActive,
        image: primaryImage.trim(),
        primaryImageMetadata: primaryImageMetadata || undefined,
        gallery: normalizedGallery,
        images: allImages.length > 0 ? allImages : ['/images/monument-fallback.svg'],
        demonstrationCapacity: {
          maxPerHour: Number(formData.maxPerHour),
          standardSlotCapacity: Number(formData.standardSlotCapacity),
        },
      };

      const res = await fetch('/api/admin/sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push('/admin/sites');
      } else {
        setError(data.message || 'Failed to register heritage monument.');
      }
    } catch (err) {
      setError('A network communication error occurred while submitting.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header and Back navigation */}
      <div>
        <Link
          href="/admin/sites"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-heritage-charcoal-500 hover:text-heritage-green transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Monuments</span>
        </Link>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-heritage-charcoal">
          Register New Heritage Monument
        </h1>
        <p className="text-xs text-heritage-charcoal-400 font-sans mt-1">
          Add an official destination record with verified ASI tariffs, visiting guidelines, and carrying capacity quotas.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Identity */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-heritage-sandstone/20">
            <Landmark className="w-4 h-4 text-heritage-green" />
            <h2 className="font-serif text-base font-bold text-heritage-charcoal">
              Monument Identity & Taxonomy
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Monument Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={handleNameChange}
                placeholder="e.g. Fatehpur Sikri"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                URL Slug * (Unique Identifier)
              </label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase() })}
                placeholder="e.g. fatehpur-sikri"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                placeholder="e.g. The Mughal City of Victory"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 bg-white focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              >
                <option value="Mughal Architecture">Mughal Architecture</option>
                <option value="Ancient Caves">Ancient Caves & Rock Cut</option>
                <option value="Temple Architecture">Temple Architecture</option>
                <option value="Forts & Palaces">Forts & Palaces</option>
                <option value="Colonial & Modern">Colonial & Modern</option>
                <option value="Archaeological Remains">Archaeological Remains</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Official Website URL
              </label>
              <input
                type="url"
                value={formData.websiteUrl}
                onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                placeholder="https://asi.nic.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Geographic Location */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-heritage-sandstone/20">
            <MapPin className="w-4 h-4 text-heritage-green" />
            <h2 className="font-serif text-base font-bold text-heritage-charcoal">
              Location & Coordinates
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans">
            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                State / Union Territory *
              </label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="e.g. Uttar Pradesh"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                City / District *
              </label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="e.g. Agra"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Postal Address
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="e.g. Fatehpur Sikri, Agra District, Uttar Pradesh 283110"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Latitude (-90 to 90)
              </label>
              <input
                type="number"
                step="any"
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Longitude (-180 to 180)
              </label>
              <input
                type="number"
                step="any"
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Official Tariff Schedule */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-heritage-sandstone/20">
            <IndianRupee className="w-4 h-4 text-heritage-green" />
            <div>
              <h2 className="font-serif text-base font-bold text-heritage-charcoal">
                Official ASI Tariff Schedule (₹ INR)
              </h2>
              <p className="text-[11px] text-heritage-charcoal-400 font-sans">
                Statutory tariffs recalculated server-side during booking creation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-sans">
            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Indian Citizen (Adult) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-heritage-charcoal-400">₹</span>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.feeIndianAdult}
                  onChange={(e) => setFormData({ ...formData, feeIndianAdult: e.target.value })}
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                SAARC / BIMSTEC Citizen *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-heritage-charcoal-400">₹</span>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.feeSaarcBimstec}
                  onChange={(e) => setFormData({ ...formData, feeSaarcBimstec: e.target.value })}
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Foreign Tourist (Non-SAARC) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-heritage-charcoal-400">₹</span>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.feeForeignerAdult}
                  onChange={(e) => setFormData({ ...formData, feeForeignerAdult: e.target.value })}
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Child (Below 15 Years) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-heritage-charcoal-400">₹</span>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.feeChild}
                  onChange={(e) => setFormData({ ...formData, feeChild: e.target.value })}
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Dome / Mausoleum Supplement (Optional)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-heritage-charcoal-400">₹</span>
                <input
                  type="number"
                  min="0"
                  value={formData.feeMausoleumSupplement}
                  onChange={(e) => setFormData({ ...formData, feeMausoleumSupplement: e.target.value })}
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 4: Operational Hours & Carrying Capacity Quotas */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-heritage-sandstone/20">
            <Clock className="w-4 h-4 text-heritage-green" />
            <h2 className="font-serif text-base font-bold text-heritage-charcoal">
              Visiting Hours & Carrying Capacity Quotas
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-sans">
            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Opening Time (HH:MM)
              </label>
              <input
                type="text"
                value={formData.openTime}
                onChange={(e) => setFormData({ ...formData, openTime: e.target.value })}
                placeholder="06:00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Closing Time (HH:MM)
              </label>
              <input
                type="text"
                value={formData.closeTime}
                onChange={(e) => setFormData({ ...formData, closeTime: e.target.value })}
                placeholder="18:00"
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Weekly Closed Day
              </label>
              <select
                value={formData.weeklyClosingDay}
                onChange={(e) => setFormData({ ...formData, weeklyClosingDay: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 bg-white focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              >
                <option value="None">Open All 7 Days (None)</option>
                <option value="Friday">Friday (e.g. Taj Mahal)</option>
                <option value="Monday">Monday (e.g. Red Fort)</option>
                <option value="Wednesday">Wednesday</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Standard Slot Capacity
              </label>
              <input
                type="number"
                min="1"
                value={formData.standardSlotCapacity}
                onChange={(e) => setFormData({ ...formData, standardSlotCapacity: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Descriptions & Guidelines */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-heritage-sandstone/30 shadow-heritage-sm space-y-5">
          <div className="flex items-center gap-2.5 pb-4 border-b border-heritage-sandstone/20">
            <Layers className="w-4 h-4 text-heritage-green" />
            <h2 className="font-serif text-base font-bold text-heritage-charcoal">
              Narrative & Visitor Guidelines
            </h2>
          </div>

          <div className="space-y-4 text-xs font-sans">
            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Overview Description *
              </label>
              <textarea
                required
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Comprehensive architectural and cultural description of the monument..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Historical Background
              </label>
              <textarea
                rows={3}
                value={formData.historicalBackground}
                onChange={(e) => setFormData({ ...formData, historicalBackground: e.target.value })}
                placeholder="Commission history, builder, dynasty era, and archaeological discovery..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>

            <div>
              <label className="block font-semibold text-heritage-charcoal mb-1">
                Visitor Instructions (One rule per line)
              </label>
              <textarea
                rows={3}
                value={formData.visitorInstructions}
                onChange={(e) => setFormData({ ...formData, visitorInstructions: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-heritage-sandstone/30 font-mono text-[11px] focus:outline-none focus:ring-2 focus:ring-heritage-green/20 focus:border-heritage-green"
              />
            </div>
          </div>
        </div>

        {/* Section 6: Destination Images & Architectural Gallery */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-heritage-gold/40 shadow-heritage-md space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-heritage-sandstone/25">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-heritage-gold/15 border border-heritage-gold/30 flex items-center justify-center text-heritage-gold-700">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-serif text-lg font-bold text-heritage-charcoal">
                  Destination Images
                </h2>
                <p className="text-xs text-heritage-charcoal-400">
                  Upload primary landmark hero photograph and architectural gallery assets.
                </p>
              </div>
            </div>

            <div className="text-[11px] font-mono text-heritage-charcoal-500 bg-heritage-ivory px-3 py-1.5 rounded-xl border border-heritage-sandstone/20">
              Supports JPEG, PNG, WebP • Max 10MB
            </div>
          </div>

          {/* Feedback messages */}
          {uploadError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
          {imageActionSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{imageActionSuccess}</span>
            </div>
          )}

          {/* Hidden File Inputs */}
          <input
            ref={primaryFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handlePrimaryUpload}
          />
          <input
            ref={galleryFileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleGalleryUpload}
          />

          {/* Primary Destination Image */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-sm font-bold text-heritage-charcoal flex items-center gap-2">
                  <Star className="w-4 h-4 text-heritage-gold fill-heritage-gold" />
                  Primary Destination Image
                </h3>
                <p className="text-xs text-heritage-charcoal-400 font-sans mt-0.5">
                  Featured on public destination cards, explore grid, and hero banner.
                </p>
              </div>

              {primaryImage && primaryImage !== '/images/monument-fallback.svg' && (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isUploadingPrimary}
                    onClick={() => primaryFileInputRef.current?.click()}
                    leftIcon={Upload}
                    className="text-xs"
                  >
                    {isUploadingPrimary ? 'Uploading...' : 'Replace Image'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemovePrimaryImage}
                    leftIcon={Trash2}
                    className="text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                  >
                    Remove
                  </Button>
                </div>
              )}
            </div>

            {/* Primary Image Preview */}
            {primaryImage && primaryImage !== '/images/monument-fallback.svg' ? (
              <div className="relative rounded-2xl overflow-hidden border border-heritage-sandstone/30 shadow-heritage-sm bg-heritage-sandstone-100">
                <SiteImage
                  src={primaryImage}
                  alt={formData.name || 'Primary monument banner'}
                  aspectRatio="aspect-[21/9] sm:aspect-[16/7]"
                  className="w-full max-h-80"
                  priority
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-heritage-charcoal/80 text-heritage-gold backdrop-blur-md border border-heritage-gold/30 shadow-md">
                    <Star className="w-3.5 h-3.5 fill-heritage-gold text-heritage-gold" />
                    Primary Photograph
                  </span>
                </div>
              </div>
            ) : (
              <div className="border-2 border-dashed border-heritage-sandstone/40 rounded-2xl p-8 text-center bg-heritage-ivory/50 hover:bg-heritage-ivory transition-colors">
                <div className="w-12 h-12 rounded-full bg-heritage-sandstone-100 text-heritage-sandstone-600 flex items-center justify-center mx-auto mb-3">
                  <Camera className="w-6 h-6" />
                </div>
                <h4 className="font-serif text-sm font-bold text-heritage-charcoal">
                  No Primary Photograph Uploaded
                </h4>
                <p className="text-xs text-heritage-charcoal-400 mt-1 max-w-md mx-auto">
                  Upload an authentic monument photograph to serve as the signature image on destination cards and headers.
                </p>
                <div className="mt-4">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isUploadingPrimary}
                    onClick={() => primaryFileInputRef.current?.click()}
                    leftIcon={Upload}
                    className="bg-heritage-green hover:bg-heritage-green-800"
                  >
                    {isUploadingPrimary ? 'Uploading...' : 'Upload Primary Image'}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Destination Gallery */}
          <div className="pt-6 border-t border-heritage-sandstone/25 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-sm font-bold text-heritage-charcoal flex items-center gap-2">
                  <Layers className="w-4 h-4 text-heritage-green" />
                  Architectural Gallery ({gallery.length})
                </h3>
                <p className="text-xs text-heritage-charcoal-400 font-sans mt-0.5">
                  Interior chambers, architectural details, and surrounding perspectives.
                </p>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isUploadingGallery}
                onClick={() => galleryFileInputRef.current?.click()}
                leftIcon={Upload}
                className="bg-heritage-ivory hover:bg-white text-heritage-charcoal"
              >
                {isUploadingGallery ? 'Uploading Gallery...' : 'Upload Gallery Images'}
              </Button>
            </div>

            {gallery.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {gallery.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="relative rounded-2xl overflow-hidden border border-heritage-sandstone/30 bg-white shadow-xs flex flex-col justify-between"
                  >
                    <div className="relative aspect-[16/10] w-full bg-heritage-sandstone-100 overflow-hidden">
                      <SiteImage
                        src={item.url}
                        alt={item.caption || `${formData.name} perspective`}
                        aspectRatio="aspect-auto"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/70 text-white backdrop-blur-xs">
                        #{index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteGalleryImage(index)}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors"
                        title="Delete image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-heritage-sandstone/30 rounded-xl p-6 text-center text-xs text-heritage-charcoal-400 bg-heritage-ivory/30">
                Optional: Upload secondary architectural perspectives to enrich visitor details page.
              </div>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Button href="/admin/sites" variant="outline">
            Cancel
          </Button>

          <Button
            type="submit"
            variant="primary"
            disabled={submitting}
            leftIcon={Save}
            className="bg-heritage-green hover:bg-heritage-green-800"
          >
            {submitting ? 'Registering Monument...' : 'Save & Publish Monument'}
          </Button>
        </div>
      </form>
    </div>
  );
}
