import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/mongodb';
import HeritageSite from '@/models/HeritageSite';
import { ensureHeritageSitesSeeded } from '@/lib/seedSites';
import { HERITAGE_SITES, getSiteBySlug } from '@/constants/heritageSites';
import { formatSiteForClient } from '@/lib/sites';

export const dynamic = 'force-dynamic';

/**
 * GET /api/sites
 * Public endpoint returning all active heritage destinations.
 * Dynamically resolves administrator-managed images, descriptions, visiting hours, tariffs,
 * and gallery photographs from MongoDB, falling back gracefully to static catalog constants.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const targetSlug = searchParams.get('slug')?.toLowerCase()?.trim();

    await connectToDatabase();
    await ensureHeritageSitesSeeded();

    if (targetSlug) {
      const siteDoc = await HeritageSite.findOne({
        $or: [{ slug: targetSlug }, { aliases: targetSlug }],
        isActive: true,
      });
      const baseSite = getSiteBySlug(targetSlug);

      if (!siteDoc && !baseSite) {
        return NextResponse.json(
          { success: false, message: 'Destination not found.' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        data: {
          site: formatSiteForClient(siteDoc, baseSite),
        },
      });
    }

    // List all active sites
    const siteDocs = await HeritageSite.find({ isActive: true }).sort({ name: 1 });

    const sites = (siteDocs && siteDocs.length > 0 ? siteDocs : HERITAGE_SITES).map((item) => {
      const isMongoose = Boolean(item.toObject);
      const plainDoc = isMongoose ? item.toObject() : item;
      const baseSite = getSiteBySlug(plainDoc.slug);
      return formatSiteForClient(plainDoc, baseSite);
    });

    return NextResponse.json({
      success: true,
      data: {
        sites,
        count: sites.length,
      },
    });
  } catch (error) {
    // Graceful fallback to static constants
    const fallbackSites = HERITAGE_SITES.map((s) => formatSiteForClient(null, s));
    return NextResponse.json({
      success: true,
      data: {
        sites: fallbackSites,
        count: fallbackSites.length,
        isFallback: true,
      },
    });
  }
}
