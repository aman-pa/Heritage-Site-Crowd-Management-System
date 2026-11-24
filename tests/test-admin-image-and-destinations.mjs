import assert from 'assert';
import { validateImageBuffer, saveUploadedImage, deleteStoredImage } from '../lib/storage.js';
import { formatSiteForClient } from '../lib/sites.js';
import { HERITAGE_SITES, getSiteBySlug } from '../constants/heritageSites.js';

console.log('🧪 Starting ANVAYA Admin Image & Destination Synchronization Tests...\n');

let passedTests = 0;

function it(desc, fn) {
  try {
    fn();
    console.log(`  ✅ ${desc}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ ${desc}`);
    console.error(err);
    process.exit(1);
  }
}

async function itAsync(desc, fn) {
  try {
    await fn();
    console.log(`  ✅ ${desc}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ ${desc}`);
    console.error(err);
    process.exit(1);
  }
}

async function run() {
  console.log('📦 1. Testing Image Format Validation:');

  it('1.1 Should validate standard JPEG SOI marker (FF D8)', () => {
    const jpegBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    const mime = validateImageBuffer(jpegBuf);
    assert.strictEqual(mime, 'image/jpeg');
  });

  it('1.2 Should validate standard PNG signature', () => {
    const pngBuf = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const mime = validateImageBuffer(pngBuf);
    assert.strictEqual(mime, 'image/png');
  });

  it('1.3 Should validate WebP signature (RIFF...WEBP)', () => {
    const webpBuf = Buffer.from([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x24, 0x00, 0x00, 0x00, // size
      0x57, 0x45, 0x42, 0x50, // WEBP
      0x56, 0x50, 0x38, 0x20, // VP8
    ]);
    const mime = validateImageBuffer(webpBuf);
    assert.strictEqual(mime, 'image/webp');
  });

  it('1.4 Should reject empty or malicious payload', () => {
    assert.throws(() => validateImageBuffer(null), /empty/i);
    assert.throws(() => validateImageBuffer(Buffer.from('<?php echo 1; ?>')), /malicious|invalid/i);
    assert.throws(() => validateImageBuffer(Buffer.from('<script>alert(1)</script>')), /malicious|invalid/i);
    assert.throws(() => validateImageBuffer(Buffer.from([0x4d, 0x5a, 0x90, 0x00])), /malicious|executable/i);
  });

  console.log('\n📦 2. Testing Image Storage & Fallback Mechanism:');

  await itAsync('2.1 Should save uploaded image to local storage or fallback without throwing', async () => {
    const pngBuf = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
      0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae,
      0x42, 0x60, 0x82,
    ]);

    const result = await saveUploadedImage({
      buffer: pngBuf,
      originalFilename: 'monument-sample.png',
      prefix: 'destinations',
    });

    assert.ok(result.success, 'Upload must succeed');
    assert.ok(result.url, 'Must return a public URL or data URL');
    assert.strictEqual(result.mimeType, 'image/png');
    assert.ok(result.storageKey, 'Must have storageKey');

    // Clean up
    await deleteStoredImage(result.url);
  });

  console.log('\n📦 3. Testing Destination Place Schema Normalization:');

  it('3.1 Should normalize static pilot site into unified client format', () => {
    const baseSite = getSiteBySlug('taj-mahal');
    assert.ok(baseSite, 'Taj Mahal must exist in constants');

    const formatted = formatSiteForClient(null, baseSite);
    assert.strictEqual(formatted.name, 'Taj Mahal');
    assert.strictEqual(formatted.slug, 'taj-mahal');
    assert.strictEqual(formatted.location, formatted.city);
    assert.ok(formatted.ticketPricing.indian > 0, 'Must have Indian entry fee');
    assert.ok(formatted.visitingHours.open, 'Must have visiting open time');
    assert.ok(formatted.capacity.maxInstantaneous > 0, 'Must have capacity');
  });

  it('3.2 Should prioritize MongoDB administrator updates over static constants', () => {
    const baseSite = getSiteBySlug('taj-mahal');

    const adminUpdatedDoc = {
      _id: '507f1f77bcf86cd799439011',
      name: 'Taj Mahal (Restored)',
      slug: 'taj-mahal',
      tagline: 'Imperial Mughal Monument of Eternal Love',
      description: 'Newly renovated marble mausoleum with advanced microclimate controls.',
      city: 'Agra Metropolitan',
      state: 'Uttar Pradesh',
      category: 'Mughal Architecture',
      image: '/uploads/destinations/dest-taj-custom.jpg',
      gallery: [
        { url: '/uploads/destinations/dest-taj-garden.jpg', caption: 'Charbagh Gardens' },
      ],
      openingHours: { open: '05:30', close: '19:00' },
      weeklyClosingDay: 'Friday',
      entryFee: {
        indianAdult: 75,
        saarcBimstec: 600,
        foreignerAdult: 1300,
        child: 0,
        mausoleumSupplement: 250,
      },
      visitorInstructions: [
        'Mandatory shoe covers required upon entry to the main plinth.',
        'No professional videography without prior ASI permit.',
      ],
      demonstrationCapacity: {
        maxPerHour: 1500,
        standardSlotCapacity: 300,
      },
      isActive: true,
    };

    const formatted = formatSiteForClient(adminUpdatedDoc, baseSite);

    // Admin updates must supersede static defaults:
    assert.strictEqual(formatted.name, 'Taj Mahal (Restored)');
    assert.strictEqual(formatted.city, 'Agra Metropolitan');
    assert.strictEqual(formatted.location, 'Agra Metropolitan');
    assert.strictEqual(formatted.image, '/uploads/destinations/dest-taj-custom.jpg');
    assert.strictEqual(formatted.gallery.length, 1);
    assert.strictEqual(formatted.visitingHours.open, '05:30');
    assert.strictEqual(formatted.visitingHours.close, '19:00');
    assert.strictEqual(formatted.ticketPricing.indian, 75);
    assert.strictEqual(formatted.ticketPricing.foreigner, 1300);
    assert.strictEqual(formatted.entryFee.indianAdult, 75);
    assert.strictEqual(formatted.rules[0], 'Mandatory shoe covers required upon entry to the main plinth.');
    assert.strictEqual(formatted.shortDescription, 'Imperial Mughal Monument of Eternal Love');
  });

  it('3.3 Should seamlessly format a brand new administrator-registered site', () => {
    const brandNewAdminSite = {
      _id: '6740c0000000000000000099',
      name: 'Fatehpur Sikri Royal Complex',
      slug: 'fatehpur-sikri',
      tagline: 'The Abandoned City of Victory',
      description: 'A masterpiece of Hindu-Muslim architectural synthesis founded by Akbar.',
      historicalBackground: 'Built between 1571 and 1585 as the capital of the Mughal Empire.',
      city: 'Fatehpur Sikri',
      state: 'Uttar Pradesh',
      category: 'Mughal Architecture',
      image: '/uploads/destinations/dest-fatehpursikri.jpg',
      gallery: [
        { url: '/uploads/destinations/dest-buland-darwaza.jpg', caption: 'Buland Darwaza' },
      ],
      openingHours: { open: '06:00', close: '18:00' },
      weeklyClosingDay: 'None',
      entryFee: {
        indianAdult: 50,
        saarcBimstec: 540,
        foreignerAdult: 650,
        child: 0,
      },
      visitorInstructions: [
        'Photography permitted throughout courtyards.',
      ],
      demonstrationCapacity: {
        maxPerHour: 800,
        standardSlotCapacity: 160,
      },
      isActive: true,
    };

    // Note: baseSite is null because it is NOT in the hardcoded HERITAGE_SITES list
    const formatted = formatSiteForClient(brandNewAdminSite, null);

    assert.ok(formatted, 'Must format without baseSite');
    assert.strictEqual(formatted.name, 'Fatehpur Sikri Royal Complex');
    assert.strictEqual(formatted.slug, 'fatehpur-sikri');
    assert.strictEqual(formatted.location, 'Fatehpur Sikri');
    assert.strictEqual(formatted.city, 'Fatehpur Sikri');
    assert.strictEqual(formatted.state, 'Uttar Pradesh');
    assert.strictEqual(formatted.image, '/uploads/destinations/dest-fatehpursikri.jpg');
    assert.strictEqual(formatted.ticketPricing.indian, 50);
    assert.strictEqual(formatted.ticketPricing.foreigner, 650);
    assert.strictEqual(formatted.visitingHours.open, '06:00');
    assert.ok(formatted.capacity.maxInstantaneous > 0, 'Must compute capacity metrics');
    assert.ok(formatted.capacity.status, 'Must compute crowd status');
  });

  console.log(`\n🎉 All ${passedTests} test assertions passed successfully!\n`);
}

run().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
