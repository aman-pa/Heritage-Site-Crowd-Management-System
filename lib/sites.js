import connectToDatabase from './mongodb.js';
import HeritageSite from '../models/HeritageSite.js';
import { HERITAGE_SITES, getSiteBySlug } from '../constants/heritageSites.js';
import { isCorruptedOrMismatchedImage } from './seedSites.js';

/**
 * Normalizes a MongoDB monument document and/or static fallback into a unified
 * client-facing schema. Guarantees that administrator-managed data (names, images,
 * descriptions, opening hours, tariffs, guidelines, and capacities) immediately
 * and seamlessly propagate to every user-facing surface (Cards, Explore, Site Details,
 * Booking Wizard, Crowd Status).
 *
 * @param {object|null} doc - MongoDB HeritageSite document (plain or Mongoose)
 * @param {object|null} [baseSite=null] - Static catalog fallback
 * @returns {object|null} Unified destination object
 */
export function formatSiteForClient(doc, baseSite = null) {
  if (!doc && !baseSite) return null;
  const plainDoc = doc?.toObject ? doc.toObject() : doc || {};
  const base = baseSite || {};

  // Resolve primary image
  const rawPrimary = plainDoc.image || (plainDoc.images && plainDoc.images[0]);
  const primaryImage =
    rawPrimary && !isCorruptedOrMismatchedImage(rawPrimary)
      ? rawPrimary
      : base.image || '/images/monument-fallback.svg';

  // Resolve gallery
  let gallery = Array.isArray(plainDoc.gallery) && plainDoc.gallery.length > 0
    ? plainDoc.gallery.filter((g) => {
        const url = typeof g === 'string' ? g : g?.url;
        return url && !isCorruptedOrMismatchedImage(url);
      })
    : [];

  if (gallery.length === 0 && Array.isArray(base.gallery) && base.gallery.length > 0) {
    gallery = base.gallery;
  }

  // Location taxonomy
  const city = plainDoc.city || base.location || base.city || 'Heritage City';
  const state = plainDoc.state || base.state || 'India';
  const country = plainDoc.country || base.country || 'India';
  const address = plainDoc.address || base.address || `${plainDoc.name || base.name}, ${city}, ${state}, India`;

  // Narratives & Descriptions
  const name = plainDoc.name || base.name || '';
  const slug = (plainDoc.slug || base.slug || '').toLowerCase().trim();
  const tagline = plainDoc.tagline !== undefined ? plainDoc.tagline : (base.tagline || '');
  const description = plainDoc.description || base.description || base.shortDescription || '';
  const shortDescription = tagline || base.shortDescription || description;
  const history = plainDoc.historicalBackground || base.history || base.historicalEra || description;
  const architecture = plainDoc.description || base.architecture || description;

  // Opening & Visiting Hours
  const openTime = plainDoc.openingHours?.open || base.visitingHours?.open || '06:00';
  const closeTime = plainDoc.openingHours?.close || base.visitingHours?.close || '18:00';
  const weeklyClosingDay = plainDoc.weeklyClosingDay || base.closedDays?.[0] || 'None';
  const visitingHours = {
    open: openTime,
    close: closeTime,
    closedOn: weeklyClosingDay !== 'None' ? [weeklyClosingDay] : (base.closedDays || base.visitingHours?.closedOn || []),
    note: weeklyClosingDay !== 'None' ? `Closed on ${weeklyClosingDay}s` : (base.visitingHours?.note || 'Open all 7 days'),
  };

  // Entry Tariffs & Pricing
  const entryFee = plainDoc.entryFee || {};
  const baseRates = base.ticketPricing || {};
  const ticketPricing = {
    indian: entryFee.indianAdult ?? baseRates.indian ?? 50,
    foreigner: entryFee.foreignerAdult ?? baseRates.foreigner ?? 1100,
    saarc: entryFee.saarcBimstec ?? baseRates.saarc ?? 540,
    child: entryFee.child ?? baseRates.child ?? 0,
    currency: 'INR',
    mausoleumSupplement: entryFee.mausoleumSupplement ?? 0,
  };

  // Crowd & Carrying Capacity
  const hourlyCap = plainDoc.demonstrationCapacity?.maxPerHour || base.hourlyCapacity || 1000;
  const standardSlot =
    plainDoc.demonstrationCapacity?.standardSlotCapacity ||
    (base.dailyCapacity ? Math.round(base.dailyCapacity / 8) : 200);
  const maxInstant = base.capacity?.maxInstantaneous || hourlyCap * 3;
  const currentSimulated = base.capacity?.currentSimulatedVisitors || Math.round(maxInstant * 0.45);
  const occupancyPercentage =
    base.capacity?.occupancyPercentage || Math.round((currentSimulated / maxInstant) * 100);
  const status =
    base.capacity?.status ||
    (occupancyPercentage > 70 ? 'high' : occupancyPercentage > 40 ? 'moderate' : 'low');

  const capacity = {
    maxInstantaneous: maxInstant,
    currentSimulatedVisitors: currentSimulated,
    occupancyPercentage,
    status,
    dailyPermits: base.capacity?.dailyPermits || hourlyCap * 10,
    current: currentSimulated,
    max: maxInstant,
  };

  // Guidelines & Instructions
  const instructionsList =
    Array.isArray(plainDoc.visitorInstructions) && plainDoc.visitorInstructions.length > 0
      ? plainDoc.visitorInstructions
      : (base.rules || [
          'Valid government-issued photo identity proof is mandatory at turnstiles.',
          'Prohibited: large baggage, camera tripods, tobacco, and matchboxes.',
          'Children below 15 years enter complimentary when accompanied by an adult.',
        ]);

  return {
    ...base,
    ...plainDoc,
    id: plainDoc._id?.toString() || base.id || slug,
    slug,
    name,
    tagline,
    location: city,
    city,
    state,
    country,
    address,
    category: plainDoc.category || base.category || 'Mughal Architecture',
    rating: base.rating || 4.8,
    reviewCount: base.reviewCount || 1200,
    description,
    shortDescription,
    history,
    architecture,
    image: primaryImage,
    primaryImageMetadata: plainDoc.primaryImageMetadata || null,
    gallery,
    images: [primaryImage, ...gallery.map((g) => (typeof g === 'string' ? g : g?.url))].filter(Boolean),
    visitingHours,
    openingHours: plainDoc.openingHours || { open: openTime, close: closeTime },
    weeklyClosingDay,
    ticketPricing,
    entryFee: {
      indianAdult: ticketPricing.indian,
      saarcBimstec: ticketPricing.saarc,
      foreignerAdult: ticketPricing.foreigner,
      child: ticketPricing.child,
      mausoleumSupplement: ticketPricing.mausoleumSupplement,
    },
    capacity,
    demonstrationCapacity: plainDoc.demonstrationCapacity || {
      maxPerHour: hourlyCap,
      standardSlotCapacity: standardSlot,
    },
    rules: instructionsList,
    keyFacts: instructionsList,
    visitorInstructions: instructionsList,
    isFeatured: plainDoc.isFeatured ?? base.isFeatured ?? true,
    isActive: plainDoc.isActive ?? base.isActive ?? true,
    websiteUrl: plainDoc.websiteUrl || base.websiteUrl || 'https://asi.nic.in',
  };
}

/**
 * Server-side helper to fetch a destination by slug with live database overrides.
 * Ensures administrator-managed images, descriptions, and gallery photos from MongoDB
 * take precedence over hardcoded static constants, while sanitizing against any corrupted legacy URLs.
 *
 * @param {string} slug - Monument slug
 * @returns {Promise<object|null>} Merged destination object or null
 */
export async function getLiveSiteBySlug(slug) {
  if (!slug) return null;
  const cleanSlug = slug.toLowerCase().trim();
  const baseSite = getSiteBySlug(cleanSlug);

  try {
    await connectToDatabase();
    const siteDoc = await HeritageSite.findOne({
      $or: [
        { slug: cleanSlug },
        { aliases: cleanSlug },
      ],
      isActive: true,
    }).lean();

    if (!siteDoc && !baseSite) {
      return null;
    }

    return formatSiteForClient(siteDoc, baseSite);
  } catch (err) {
    // Graceful fallback to static constants if DB connection fails
    return baseSite ? formatSiteForClient(null, baseSite) : null;
  }
}

/**
 * Server-side helper to fetch all active destinations with live database overrides.
 * @returns {Promise<Array<object>>}
 */
export async function getLiveSites() {
  try {
    await connectToDatabase();
    const siteDocs = await HeritageSite.find({ isActive: true }).sort({ name: 1 }).lean();

    if (!siteDocs || siteDocs.length === 0) {
      return HERITAGE_SITES.map((s) => formatSiteForClient(null, s));
    }

    return siteDocs.map((doc) => formatSiteForClient(doc, getSiteBySlug(doc.slug)));
  } catch (err) {
    return HERITAGE_SITES.map((s) => formatSiteForClient(null, s));
  }
}
