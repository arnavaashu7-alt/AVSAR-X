import { PrismaClient } from "@prisma/client";
import { hashPassword, encryptSensitive, maskAccountNumber, maskPan } from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Avsar-X V2 database...");

  // 1. Platform Settings
  await prisma.platformSetting.upsert({
    where: { key: "commission_rate_pct" },
    update: {},
    create: { key: "commission_rate_pct", value: "6.5" },
  });

  // 2. Superadmin account (requested explicitly: arnavaashu7@gmail.com)
  const superAdmin = await prisma.user.upsert({
    where: { email: "arnavaashu7@gmail.com" },
    update: { role: "SUPERADMIN", status: "ACTIVE" },
    create: {
      email: "arnavaashu7@gmail.com",
      name: "Arnav (Superadmin)",
      phone: "+91 9800000001",
      passwordHash: hashPassword("AvsarX@Super2027!"),
      role: "SUPERADMIN",
      status: "ACTIVE",
      mfaEnabled: true,
      avatarColor: "#a3e635",
    },
  });

  // 3. Regular Admin account
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@avsarx.demo" },
    update: {},
    create: {
      email: "admin@avsarx.demo",
      name: "Meera Nair (Review Admin)",
      phone: "+91 9800000002",
      passwordHash: hashPassword("Admin@Avsar2027!"),
      role: "ADMIN",
      status: "ACTIVE",
      mfaEnabled: true,
      avatarColor: "#22d3ee",
    },
  });

  // 4. Demo Customer accounts
  const customer1 = await prisma.user.upsert({
    where: { email: "customer@avsarx.demo" },
    update: {},
    create: {
      email: "customer@avsarx.demo",
      name: "Rohan Verma",
      phone: "+91 9876501001",
      passwordHash: hashPassword("Customer@2027!"),
      role: "CUSTOMER",
      status: "ACTIVE",
      avatarColor: "#38bdf8",
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: "ananya.rao@avsarx.demo" },
    update: {},
    create: {
      email: "ananya.rao@avsarx.demo",
      name: "Ananya Rao",
      phone: "+91 9876501002",
      passwordHash: hashPassword("Customer@2027!"),
      role: "CUSTOMER",
      status: "ACTIVE",
      avatarColor: "#f59e0b",
    },
  });

  // 5. Demo Founder accounts
  const founderUser1 = await prisma.user.upsert({
    where: { email: "founder@avsarx.demo" },
    update: {},
    create: {
      email: "founder@avsarx.demo",
      name: "Vikramaditya Kulkarni",
      phone: "+91 9822001122",
      passwordHash: hashPassword("Founder@2027!"),
      role: "FOUNDER",
      status: "ACTIVE",
      avatarColor: "#22d3ee",
    },
  });

  const founderUser2 = await prisma.user.upsert({
    where: { email: "kavya.menon@avsarx.demo" },
    update: {},
    create: {
      email: "kavya.menon@avsarx.demo",
      name: "Kavya Menon",
      phone: "+91 9845003344",
      passwordHash: hashPassword("Founder@2027!"),
      role: "FOUNDER",
      status: "ACTIVE",
      avatarColor: "#10b981",
    },
  });

  const founderUser3 = await prisma.user.upsert({
    where: { email: "siddharth.jain@avsarx.demo" },
    update: {},
    create: {
      email: "siddharth.jain@avsarx.demo",
      name: "Siddharth Jain",
      phone: "+91 9811005566",
      passwordHash: hashPassword("Founder@2027!"),
      role: "FOUNDER",
      status: "ACTIVE",
      avatarColor: "#f59e0b",
    },
  });

  // 6. Founder Profiles & Businesses
  const fp1 = await prisma.founderProfile.upsert({
    where: { userId: founderUser1.id },
    update: {},
    create: {
      userId: founderUser1.id,
      bio: "Embedded systems engineer with 9 years in power electronics and IoT hardware built in Pune.",
      city: "Pune",
      state: "Maharashtra",
      linkedinUrl: "https://example.com/demo-founder-vikram",
      kycConsentAt: new Date("2026-11-10"),
      identityMethod: "DIGILOCKER_PARTNER",
      identityStatus: "APPROVED",
      encryptedIdRef: encryptSensitive("DEMO-REF-DL-9912"),
      idLast4: "9912",
      mobileVerified: true,
      emailVerified: true,
      overallStatus: "VERIFIED",
      reviewerNotes: "Demo seed: Identity and contact consistency reviewed.",
      verifiedAt: new Date("2026-11-15"),
    },
  });

  const biz1 = await prisma.business.upsert({
    where: { id: "demo-biz-suryagrid" },
    update: {},
    create: {
      id: "demo-biz-suryagrid",
      founderId: fp1.id,
      legalName: "SuryaGrid Devices Pvt. Ltd. (Demo)",
      entityType: "PRIVATE_LIMITED",
      panEncrypted: encryptSensitive("AABCS1234F"),
      panMasked: maskPan("AABCS1234F"),
      cinOrRegNo: "U31900PN2024PTC000101",
      gstRequired: true,
      gstNumber: "27AABCS1234F1Z5",
      address: "Plot 14, Baner Tech Park",
      city: "Pune",
      state: "Maharashtra",
      pincode: "411045",
      ownershipDetails: "Vikramaditya Kulkarni (72%), Priya Deshmukh (28%) — Demo data",
      bankHolderName: "SuryaGrid Devices Pvt. Ltd.",
      bankAccountMasked: maskAccountNumber("50200012348891"),
      bankIfsc: "HDFC0001234",
      verificationStatus: "APPROVED",
      verifiedAt: new Date("2026-11-16"),
    },
  });

  const fp2 = await prisma.founderProfile.upsert({
    where: { userId: founderUser2.id },
    update: {},
    create: {
      userId: founderUser2.id,
      bio: "Industrial designer focused on compact Indian kitchenware and zero-waste daily essentials.",
      city: "Bengaluru",
      state: "Karnataka",
      kycConsentAt: new Date("2026-11-12"),
      identityMethod: "OFFLINE_AADHAAR_XML",
      identityStatus: "APPROVED",
      encryptedIdRef: encryptSensitive("DEMO-REF-XML-4421"),
      idLast4: "4421",
      mobileVerified: true,
      emailVerified: true,
      overallStatus: "VERIFIED",
      reviewerNotes: "Demo seed: Offline XML signature verified without storing Aadhaar number.",
      verifiedAt: new Date("2026-11-18"),
    },
  });

  const biz2 = await prisma.business.upsert({
    where: { id: "demo-biz-rasoiworks" },
    update: {},
    create: {
      id: "demo-biz-rasoiworks",
      founderId: fp2.id,
      legalName: "RasoiWorks Hardware LLP (Demo)",
      entityType: "LLP",
      panEncrypted: encryptSensitive("AABFR5678K"),
      panMasked: maskPan("AABFR5678K"),
      cinOrRegNo: "LLP-AAZ-4410",
      gstRequired: false,
      gstNumber: null,
      address: "19 Indiranagar 2nd Stage",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560038",
      ownershipDetails: "Kavya Menon (60%), Arjun Menon (40%) — Below GST threshold demo entity",
      bankHolderName: "RasoiWorks Hardware LLP",
      bankAccountMasked: maskAccountNumber("30900098765432"),
      bankIfsc: "ICIC0000456",
      verificationStatus: "APPROVED",
      verifiedAt: new Date("2026-11-19"),
    },
  });

  const fp3 = await prisma.founderProfile.upsert({
    where: { userId: founderUser3.id },
    update: {},
    create: {
      userId: founderUser3.id,
      bio: "Audio and thermal hardware creator building rugged travel electronics for Indian climates.",
      city: "Jaipur",
      state: "Rajasthan",
      kycConsentAt: new Date("2026-12-20"),
      identityMethod: "ALTERNATIVE_ID",
      identityStatus: "PENDING",
      encryptedIdRef: encryptSensitive("DEMO-REF-PASS-7780"),
      idLast4: "7780",
      mobileVerified: true,
      emailVerified: true,
      overallStatus: "UNDER_REVIEW",
      reviewerNotes: "Awaiting final admin review of prototype demo video.",
    },
  });

  const biz3 = await prisma.business.upsert({
    where: { id: "demo-biz-aravalitech" },
    update: {},
    create: {
      id: "demo-biz-aravalitech",
      founderId: fp3.id,
      legalName: "Aravali Utility Labs OPC (Demo)",
      entityType: "OPC",
      panEncrypted: encryptSensitive("AABCA9012M"),
      panMasked: maskPan("AABCA9012M"),
      cinOrRegNo: "U26400RJ2026OPC001290",
      gstRequired: true,
      gstNumber: "08AABCA9012M1Z2",
      address: "C-Scheme Innovation Hub, Tower B",
      city: "Jaipur",
      state: "Rajasthan",
      pincode: "302001",
      ownershipDetails: "Siddharth Jain (100%)",
      bankHolderName: "Aravali Utility Labs OPC",
      bankAccountMasked: maskAccountNumber("60100045671234"),
      bankIfsc: "SBIN0000789",
      verificationStatus: "PENDING",
    },
  });

  // 7. Products & Campaigns (6 categories covered — all explicitly labelled isDemoData: true)
  const dayMs = 86400000;
  const now = Date.now();

  const productConfigs = [
    {
      slug: "kiran-mini-solar-ups",
      founderId: fp1.id,
      businessId: biz1.id,
      title: "Kiran Mini Solar UPS",
      tagline: "Backup Wi-Fi router, desk lamp, and laptop for 8+ hours using balcony solar.",
      description:
        "Designed specifically for Indian power cuts, Kiran Mini integrates a LiFePO4 battery pack, MPPT balcony solar charge controller, and pure-sine USB-C PD 65W output in an IP54 aluminum shell. Pre-bookings validate our first 120-unit pilot production run in Pune. (Demonstration listing for Avsar-X V2 sandbox.)",
      category: "Eco & Solar",
      galleryJson: JSON.stringify(["/products/eco-solar.svg", "/products/electronics.svg"]),
      specsJson: JSON.stringify([
        { label: "Battery Chemistry", value: "LiFePO4 — 256Wh (3,000+ cycles)" },
        { label: "Output Ports", value: "USB-C PD 65W × 2, DC 12V Router Port × 2" },
        { label: "Solar Input", value: "MPPT up to 100W panel" },
        { label: "Weight", value: "2.4 kg (Anodized Aluminum)" },
        { label: "Warranty", value: "2 Years Carry-in" },
      ]),
      prototypeNotes: "Working EVT-2 prototype stress-tested at 45°C ambient. BIS certification filing planned post-target.",
      manufacturingPlan: "Enclosure CNC & anodizing in Chakan (Pune); PCB assembly via ISO-certified EMS partner.",
      estimatedDelivery: "May 2027",
      status: "APPROVED",
      priceInr: 6499,
      minBookingTarget: 120,
      maxCapacity: 300,
      campaignStatus: "LIVE",
      daysRemaining: 19,
      isFeatured: true,
      badges: ["FOUNDER_VERIFIED", "BUSINESS_VERIFIED", "PROTOTYPE_INSPECTED", "MANUFACTURING_REVIEWED"],
      confirmedSeedQty: 4, // Matches actual seeded verified bookings below!
    },
    {
      slug: "vayu-sense-air-node",
      founderId: fp1.id,
      businessId: biz1.id,
      title: "VayuSense Desk AQI Node",
      tagline: "Compact laser-particulate monitor with CO₂, humidity, and local-only MQTT alerts.",
      description:
        "No mandatory cloud subscription. VayuSense combines a Plantower PM2.5 laser sensor, NDIR CO₂ cell, and high-contrast OLED display to track indoor air quality during peak winter smog across Indian cities. Built for desks, clinics, and classrooms.",
      category: "Smart Technology",
      galleryJson: JSON.stringify(["/products/smart-tech.svg", "/products/electronics.svg"]),
      specsJson: JSON.stringify([
        { label: "Sensors", value: "PM2.5/PM10 Laser, NDIR CO₂, Temp/RH" },
        { label: "Connectivity", value: "Wi-Fi + Local MQTT & Home Assistant" },
        { label: "Display", value: "2.1-inch Anti-Glare OLED" },
        { label: "Power", value: "USB-C 5V / 1A" },
      ]),
      prototypeNotes: "DVT units running 60-day calibration comparison against reference monitors.",
      manufacturingPlan: "Injection-molded ABS shell from Bengaluru mold shop; final assembly & calibration in Pune.",
      estimatedDelivery: "June 2027",
      status: "APPROVED",
      priceInr: 3299,
      minBookingTarget: 150,
      maxCapacity: 400,
      campaignStatus: "LIVE",
      daysRemaining: 28,
      isFeatured: true,
      badges: ["FOUNDER_VERIFIED", "BUSINESS_VERIFIED", "PROTOTYPE_INSPECTED", "DELIVERY_HISTORY"],
      confirmedSeedQty: 2,
    },
    {
      slug: "tadka-precision-induction-pot",
      founderId: fp2.id,
      businessId: biz2.id,
      title: "TadkaCore Precision Kettle-Pot",
      tagline: "Temperature-locked tri-ply spice tempering & slow-simmer cooker for tiny kitchens.",
      description:
        "Engineered for hostels, studios, and modern Indian homes. Holds exact temperatures from 60°C (chai/milk warming) to 210°C (safe tadka tempering) with a removable dishwasher-safe stainless steel vessel and auto dry-boil cutoff.",
      category: "Home & Kitchen",
      galleryJson: JSON.stringify(["/products/home-kitchen.svg"]),
      specsJson: JSON.stringify([
        { label: "Capacity", value: "1.8 Liters (Tri-ply 304 SS)" },
        { label: "Wattage", value: "1200W Variable PID Control" },
        { label: "Safety", value: "Thermal Fuse + Dry-boil Auto Cutoff" },
        { label: "Cord", value: "1.2m Braided ISI Plug" },
      ]),
      prototypeNotes: "Food-grade material compliance lab test draft attached privately for admin review.",
      manufacturingPlan: "SS vessel stamping partner in Faridabad; heater base assembly in Peenya, Bengaluru.",
      estimatedDelivery: "July 2027",
      status: "APPROVED",
      priceInr: 2899,
      minBookingTarget: 100,
      maxCapacity: 250,
      campaignStatus: "LIVE",
      daysRemaining: 11,
      isFeatured: true,
      badges: ["FOUNDER_VERIFIED", "BUSINESS_VERIFIED", "PROTOTYPE_INSPECTED"],
      confirmedSeedQty: 1,
    },
    {
      slug: "monsoon-dry-commuter-pack",
      founderId: fp2.id,
      businessId: biz2.id,
      title: "MeghaSeal 22L Commuter Pack",
      tagline: "RF-welded monsoon-proof laptop backpack made from recycled ocean-bound ripstop.",
      description:
        "Built for Indian monsoons and metro commutes. Features a suspended 16-inch laptop vault, quick-dry air-channel back panel, hidden metro-card sleeve, and reflective safety trims with zero exposed stitching on rain seams.",
      category: "Lifestyle",
      galleryJson: JSON.stringify(["/products/lifestyle.svg"]),
      specsJson: JSON.stringify([
        { label: "Volume", value: "22 Liters (Suspended 16\" Laptop Sleeve)" },
        { label: "Waterproofing", value: "IPX6 RF-Welded Roll-top Compartment" },
        { label: "Fabric", value: "420D Recycled Ripstop Nylon" },
        { label: "Weight", value: "880 g" },
      ]),
      prototypeNotes: "Tested under 2-hour simulated heavy rainfall rig in Bengaluru.",
      manufacturingPlan: "Small-batch cut-and-weld partner in Tiruppur & Bengaluru.",
      estimatedDelivery: "April 2027",
      status: "APPROVED",
      priceInr: 2499,
      minBookingTarget: 80,
      maxCapacity: 200,
      campaignStatus: "LIVE",
      daysRemaining: 7,
      isFeatured: false,
      badges: ["FOUNDER_VERIFIED", "BUSINESS_VERIFIED", "MANUFACTURING_REVIEWED"],
      confirmedSeedQty: 0,
    },
    {
      slug: "shakti-fold-gan-100w",
      founderId: fp3.id,
      businessId: biz3.id,
      title: "ShaktiFold 100W GaN Charger",
      tagline: "Pocket-sized India-pin GaN charger with thermal surge protection for unstable grids.",
      description:
        "Engineered with wide-input voltage tolerance (90V–300V AC) and transient surge suppression ideal for Indian rail coaches, older hostel sockets, and frequent voltage swings. Charges a laptop, phone, and earbuds simultaneously.",
      category: "Electronics",
      galleryJson: JSON.stringify(["/products/electronics.svg"]),
      specsJson: JSON.stringify([
        { label: "Output", value: "100W Max (2× USB-C PD 3.0 + 1× USB-A)" },
        { label: "Plug Type", value: "BIS Type-D Indian 3-Pin (Reinforced)" },
        { label: "Surge Rating", value: "4kV Line-Neutral Protection" },
      ]),
      prototypeNotes: "Pending final thermal camera review by Avsar-X hardware team.",
      manufacturingPlan: "EMS sourcing in Noida; safety compliance batch testing queued.",
      estimatedDelivery: "August 2027",
      status: "UNDER_VERIFICATION",
      priceInr: 2199,
      minBookingTarget: 200,
      maxCapacity: 500,
      campaignStatus: "UNDER_VERIFICATION",
      daysRemaining: 45,
      isFeatured: false,
      badges: [],
      confirmedSeedQty: 0,
    },
    {
      slug: "chakr-pocket-multitool",
      founderId: fp2.id,
      businessId: biz2.id,
      title: "Chakr Titanium Utility Key",
      tagline: "TSA-friendly 9-in-1 hardened steel everyday pocket tool with magnetic hex bit.",
      description:
        "Precision laser-cut from recycled 420HC steel with an anti-fingerprint stonewash finish. Packs box opener, spoke wrench, flat/Phillips bit holder, bottle opener, and parcel tape hook onto a standard keychain.",
      category: "Daily Utility",
      galleryJson: JSON.stringify(["/products/daily-utility.svg"]),
      specsJson: JSON.stringify([
        { label: "Material", value: "420HC Hardened Stainless Steel (54 HRC)" },
        { label: "Dimensions", value: "68 × 24 × 4 mm" },
        { label: "Weight", value: "31 g" },
      ]),
      prototypeNotes: "Final production sample approved; laser-cutting tooling ready.",
      manufacturingPlan: "CNC waterjet batch production in Peenya, Bengaluru.",
      estimatedDelivery: "March 2027",
      status: "APPROVED",
      priceInr: 799,
      minBookingTarget: 5,
      maxCapacity: 250,
      campaignStatus: "SUCCESSFUL",
      daysRemaining: 0,
      isFeatured: true,
      badges: ["FOUNDER_VERIFIED", "BUSINESS_VERIFIED", "PROTOTYPE_INSPECTED", "MANUFACTURING_REVIEWED", "DELIVERY_HISTORY"],
      confirmedSeedQty: 5,
    },
  ];

  const createdCampaigns: Record<string, { campaignId: string; productId: string; priceInr: number }> = {};

  for (const cfg of productConfigs) {
    const product = await prisma.product.upsert({
      where: { slug: cfg.slug },
      update: {},
      create: {
        slug: cfg.slug,
        founderId: cfg.founderId,
        businessId: cfg.businessId,
        title: cfg.title,
        tagline: cfg.tagline,
        description: cfg.description,
        category: cfg.category,
        specsJson: cfg.specsJson,
        galleryJson: cfg.galleryJson,
        prototypeNotes: cfg.prototypeNotes,
        manufacturingPlan: cfg.manufacturingPlan,
        estimatedDelivery: cfg.estimatedDelivery,
        isDemoData: true,
        status: cfg.status,
      },
    });

    const campaign = await prisma.campaign.upsert({
      where: { productId: product.id },
      update: {},
      create: {
        productId: product.id,
        priceInr: cfg.priceInr,
        minBookingTarget: cfg.minBookingTarget,
        maxCapacity: cfg.maxCapacity,
        confirmedBookings: 0, // Will be derived strictly from verified seeded bookings below!
        startDate: new Date(now - 14 * dayMs),
        endDate: new Date(now + cfg.daysRemaining * dayMs),
        status: cfg.campaignStatus,
        refundPolicy:
          "If the campaign does not achieve its minimum booking target by the deadline, a full refund is initiated via the approved payment-partner arrangement within 5–7 business days.",
        cancellationPolicy:
          "Customers may cancel a pre-booking prior to campaign lock/success declaration. After manufacturing begins, cancellations are subject to disclosed production-stage terms.",
        commissionRatePct: 6.5,
        termsLockedAt: cfg.campaignStatus === "LIVE" || cfg.campaignStatus === "SUCCESSFUL" ? new Date(now - 14 * dayMs) : null,
        isFeatured: cfg.isFeatured,
      },
    });

    createdCampaigns[cfg.slug] = { campaignId: campaign.id, productId: product.id, priceInr: cfg.priceInr };

    // Verification badges (explicit records reviewed by admin)
    for (const badge of cfg.badges) {
      const existing = await prisma.verificationRecord.findFirst({
        where: { targetId: product.id, badgeType: badge },
      });
      if (!existing) {
        await prisma.verificationRecord.create({
          data: {
            targetType:
              badge === "FOUNDER_VERIFIED"
                ? "FOUNDER"
                : badge === "BUSINESS_VERIFIED"
                ? "BUSINESS"
                : badge === "PROTOTYPE_INSPECTED"
                ? "PROTOTYPE"
                : badge === "MANUFACTURING_REVIEWED"
                ? "MANUFACTURING"
                : "DELIVERY",
            targetId: product.id,
            badgeType: badge,
            status: "APPROVED",
            evidenceNotes: "Seeded demonstration verification approved by Review Admin.",
            reviewerId: adminUser.id,
            reason: "Documentation and inspection checklist completed (demo record).",
            reviewedAt: new Date(now - 16 * dayMs),
          },
        });
      }
    }

    // Manufacturing milestones
    const msCount = await prisma.manufacturingMilestone.count({ where: { campaignId: campaign.id } });
    if (msCount === 0) {
      const stages = [
        { stage: "PREPARATION", title: "Tooling & DFM Finalized", status: cfg.campaignStatus === "SUCCESSFUL" ? "COMPLETED" : "IN_PROGRESS" },
        { stage: "MATERIAL_PROCUREMENT", title: "BOM & Supplier POs Issued", status: cfg.campaignStatus === "SUCCESSFUL" ? "COMPLETED" : "UPCOMING" },
        { stage: "PRODUCTION_STARTED", title: "Pilot Batch Production", status: cfg.campaignStatus === "SUCCESSFUL" ? "IN_PROGRESS" : "UPCOMING" },
        { stage: "QUALITY_INSPECTION", title: "QA & Safety Checks", status: "UPCOMING" },
        { stage: "PACKAGING", title: "Protective Packaging", status: "UPCOMING" },
        { stage: "SHIPPING", title: "Carrier Dispatch", status: "UPCOMING" },
        { stage: "DELIVERY", title: "Customer Delivery", status: "UPCOMING" },
      ];
      for (const s of stages) {
        await prisma.manufacturingMilestone.create({
          data: {
            campaignId: campaign.id,
            stage: s.stage,
            title: s.title,
            description: `Milestone tracking for ${cfg.title} — ${s.title}.`,
            status: s.status,
            evidenceNotes: s.status === "COMPLETED" ? "Sample batch sign-off sheet attached (demo)." : "",
            completedAt: s.status === "COMPLETED" ? new Date(now - 4 * dayMs) : null,
            updatedById: cfg.founderId === fp1.id ? founderUser1.id : founderUser2.id,
          },
        });
      }
    }
  }

  // 8. Verified Sandbox Bookings & Payments (keeps confirmedBookings 100% consistent!)
  const seedBookings = [
    { key: "seed-bk-1", slug: "kiran-mini-solar-ups", userId: customer1.id, qty: 2, method: "UPI" },
    { key: "seed-bk-2", slug: "kiran-mini-solar-ups", userId: customer2.id, qty: 2, method: "CARD" },
    { key: "seed-bk-3", slug: "vayu-sense-air-node", userId: customer1.id, qty: 1, method: "NETBANKING" },
    { key: "seed-bk-4", slug: "vayu-sense-air-node", userId: customer2.id, qty: 1, method: "UPI" },
    { key: "seed-bk-5", slug: "tadka-precision-induction-pot", userId: customer1.id, qty: 1, method: "CARD" },
    { key: "seed-bk-6", slug: "chakr-pocket-multitool", userId: customer1.id, qty: 2, method: "UPI" },
    { key: "seed-bk-7", slug: "chakr-pocket-multitool", userId: customer2.id, qty: 3, method: "UPI" },
  ];

  for (const sb of seedBookings) {
    const info = createdCampaigns[sb.slug];
    if (!info) continue;
    const existing = await prisma.booking.findUnique({ where: { idempotencyKey: sb.key } });
    if (existing) continue;

    const total = info.priceInr * sb.qty;
    const bk = await prisma.booking.create({
      data: {
        bookingCode: `AVX-${sb.key.toUpperCase()}`,
        campaignId: info.campaignId,
        userId: sb.userId,
        quantity: sb.qty,
        unitPriceInr: info.priceInr,
        totalAmountInr: total,
        idempotencyKey: sb.key,
        status: "CONFIRMED",
        shippingAddressJson: JSON.stringify({
          name: sb.userId === customer1.id ? "Rohan Verma" : "Ananya Rao",
          phone: "9876501001",
          line1: "24 MG Road (Demo Address)",
          city: "Bengaluru",
          state: "Karnataka",
          pincode: "560001",
        }),
      },
    });

    await prisma.payment.create({
      data: {
        bookingId: bk.id,
        provider: "AVSARX_SANDBOX_PG",
        providerOrderId: `ord_sbx_${sb.key}`,
        providerPaymentId: `pay_sbx_${sb.key}`,
        idempotencyKey: `pay-idem-${sb.key}`,
        method: sb.method,
        amountInr: total,
        status: "RECONCILED",
        isSandbox: true,
        webhookVerified: true,
        receiptNumber: `RCPT-AVX-${sb.key.toUpperCase()}`,
      },
    });

    await prisma.campaign.update({
      where: { id: info.campaignId },
      data: { confirmedBookings: { increment: sb.qty } },
    });

    // Verified purchase review on Chakr multitool by customer1
    if (sb.key === "seed-bk-6") {
      await prisma.review.upsert({
        where: { bookingId: bk.id },
        update: {},
        create: {
          productId: info.productId,
          userId: sb.userId,
          bookingId: bk.id,
          rating: 5,
          comment:
            "Clear verification details and milestone photos gave confidence to pre-book this pilot run. (Demo verified-booking review.)",
          founderReply: "Thank you for backing the pilot batch! Tooling sign-off is live in the milestones tab.",
          founderRepliedAt: new Date(now - 2 * dayMs),
          moderationStatus: "VISIBLE",
        },
      });
    }
  }

  // 9. Sample Fraud Alert & Complaint for Admin dashboard testing
  const faCount = await prisma.fraudAlert.count();
  if (faCount === 0) {
    await prisma.fraudAlert.create({
      data: {
        entityType: "PRODUCT",
        entityId: createdCampaigns["shakti-fold-gan-100w"].productId,
        ruleCode: "MISSING_THERMAL_DEMO",
        severity: "LOW",
        summary:
          "Demo alert: ShaktiFold 100W GaN Charger submitted without attached thermal camera report. Queue for human reviewer check.",
        status: "OPEN",
      },
    });
  }

  const cmpCount = await prisma.complaint.count();
  if (cmpCount === 0) {
    await prisma.complaint.create({
      data: {
        ticketCode: "TKT-AVX-1001",
        userId: customer1.id,
        targetType: "PLATFORM",
        subject: "Question about sandbox refund receipt format",
        description:
          "Demo support ticket: Confirming whether GST invoice breakdown appears once a campaign switches from LIVE to SUCCESSFUL.",
        status: "OPEN",
      },
    });
  }

  // 10. Initial Audit Log
  const logCount = await prisma.auditLog.count();
  if (logCount === 0) {
    await prisma.auditLog.create({
      data: {
        actorId: superAdmin.id,
        actorRole: "SUPERADMIN",
        action: "PLATFORM_BOOTSTRAP",
        resource: "PlatformSetting",
        detailsJson: JSON.stringify({
          superadminEmail: "arnavaashu7@gmail.com",
          commissionRatePct: 6.5,
          mode: "sandbox",
        }),
      },
    });
  }

  console.log("Seed completed successfully.");
  console.log("Test Accounts:");
  console.log("  SUPERADMIN: arnavaashu7@gmail.com / AvsarX@Super2027!");
  console.log("  ADMIN:      admin@avsarx.demo     / Admin@Avsar2027!");
  console.log("  FOUNDER:    founder@avsarx.demo   / Founder@2027!");
  console.log("  CUSTOMER:   customer@avsarx.demo  / Customer@2027!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
