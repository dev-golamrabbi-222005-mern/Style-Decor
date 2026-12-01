const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const { loadEnv } = require("../src/config/env");
const { createDbClient } = require("../src/config/db");

const SEED_SERVICES = [
  {
    service_name: "Wedding Stage & Mandap",
    cost: 45000,
    unit: "event",
    category: "wedding",
    description:
      "Bespoke floral mandaps, luxury drape staging, and chandelier ambience crafted for unforgettable wedding receptions.",
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80",
  },
  {
    service_name: "Home Interior Styling",
    cost: 1200,
    unit: "sqft",
    category: "home",
    description:
      "Warm modern residential makeovers combining custom lighting, accent walls, and curated furnishings.",
    image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80",
  },
  {
    service_name: "Corporate & Seminar Setup",
    cost: 30000,
    unit: "event",
    category: "seminar",
    description:
      "Branded stage backdrops, acoustic zoning, and executive lounge seating for conferences and product launches.",
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80",
  },
  {
    service_name: "On-Site Design Consultation",
    cost: 3500,
    unit: "session",
    category: "consultation",
    description:
      "One-on-one spatial walkthrough with a senior lead decorator, moodboard blueprint, and itemized budget forecast.",
    image: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80",
  },
];

const SEED_PACKAGES = [
  {
    package_name: "Royal Orchid Wedding Stage",
    parent_service: "Wedding Stage & Mandap",
    price: 115000,
    delivery_time: "48 Hours Setup",
    description: "Grand 24ft floral arch, crystal chandeliers, velvet lounge seating, and walkway pedestals.",
    features: ["Fresh Orchid & Rose Canopy", "Warm DMX Uplighting", "Bride & Groom Sofa Suite", "Aisle Floral Pillars"],
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80",
  },
  {
    package_name: "Intimate Nikah & Holud Lounge",
    parent_service: "Wedding Stage & Mandap",
    price: 48000,
    delivery_time: "24 Hours Setup",
    description: "Vibrant marigold and jasmine canopy with brass accents and bohemian floor cushions.",
    features: ["Marigold Floral Curtain", "Rattan Lounge Seating", "Custom Brass Lanterns", "Photo Corner"],
    image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1000&q=80",
  },
  {
    package_name: "Scandinavian Living Makeover",
    parent_service: "Home Interior Styling",
    price: 75000,
    delivery_time: "5 Days",
    description: "Minimalist living room transformation with warm oak textures, linen drapery, and recessed LED accents.",
    features: ["3D Moodboard Preview", "Custom Linen Curtains", "Ambient Wall Sconces", "Curated Wall Art"],
    image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80",
  },
  {
    package_name: "Executive Summit Backdrop",
    parent_service: "Corporate & Seminar Setup",
    price: 65000,
    delivery_time: "18 Hours Setup",
    description: "High-contrast LED-framed stage with podium branding and VIP registration lounge.",
    features: ["LED Branded Backdrop", "Executive Podium & Audio", "VIP Lounge Pods", "Directional Signage"],
    image: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1000&q=80",
  },
  {
    package_name: "Studio Blueprint Consultation",
    parent_service: "On-Site Design Consultation",
    price: 3500,
    delivery_time: "90 Min Session",
    description: "In-studio or on-site space audit with color palette samples and full execution roadmap.",
    features: ["Site Measurement", "Material Swatch Kit", "3-Tier Cost Estimate", "Dedicated Lead Stylist"],
    image: "https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1000&q=80",
  },
];

const SEED_REVIEWS = [
  {
    userName: "Nusrat Jahan",
    user_photoURL: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
    ratings: 5,
    review: "StyleDecor transformed our reception hall beyond what we imagined. Real-time tracking kept us stress-free!",
    date: new Date("2026-10-14"),
  },
  {
    userName: "Tanvir Ahmed",
    user_photoURL: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    ratings: 5,
    review: "Booked the corporate summit backdrop and the crew arrived ahead of schedule with spotless execution.",
    date: new Date("2026-11-02"),
  },
];

const SEED_DECORATORS = [
  {
    email: "demoDecorator.styledecor@gmail.com",
    displayName: "Elena Vance",
    photoURL: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
    experience: 8,
    specialty: "Luxury Wedding Stage & Floral Design",
    role: "decorator",
    status: "available",
    applicationStatus: "approved",
  },
  {
    email: "farhan.stylist@styledecor.local",
    displayName: "Farhan Rahman",
    photoURL: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80",
    experience: 6,
    specialty: "Modern Residential & Lighting Architecture",
    role: "decorator",
    status: "available",
    applicationStatus: "approved",
  },
  {
    email: "nadia.karim@styledecor.local",
    displayName: "Nadia Karim",
    photoURL: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
    experience: 5,
    specialty: "Corporate Summits & Brand Experiences",
    role: "decorator",
    status: "available",
    applicationStatus: "approved",
  },
];

async function runSeed() {
  const env = loadEnv(process.env);
  const { client, connect } = createDbClient(env.mongoUri, env.DB_NAME);

  try {
    const { collections } = await connect();

    for (const service of SEED_SERVICES) {
      await collections.servicesCollection.updateOne(
        { service_name: service.service_name },
        { $setOnInsert: { ...service, createdAt: new Date() } },
        { upsert: true }
      );
    }

    for (const pkg of SEED_PACKAGES) {
      await collections.packagesCollection.updateOne(
        { package_name: pkg.package_name },
        { $setOnInsert: { ...pkg, createdAt: new Date() } },
        { upsert: true }
      );
    }

    for (const dec of SEED_DECORATORS) {
      await collections.decoratorsCollection.updateOne(
        { email: dec.email },
        { $setOnInsert: { ...dec, appliedAt: new Date() } },
        { upsert: true }
      );
    }

    const warehousesPath = path.resolve(
      __dirname,
      "../../Style-Decor_Client/public/warehouses.json"
    );
    if (fs.existsSync(warehousesPath)) {
      const coverageCount = await collections.coverageCollection.estimatedDocumentCount();
      if (coverageCount === 0) {
        const areas = JSON.parse(fs.readFileSync(warehousesPath, "utf8"));
        if (Array.isArray(areas) && areas.length > 0) {
          await collections.coverageCollection.insertMany(areas);
        }
      }
    }

    const reviewCount = await collections.reviewsCollection.estimatedDocumentCount();
    if (reviewCount === 0) {
      await collections.reviewsCollection.insertMany(SEED_REVIEWS);
    }

    console.log("✅ Seed completed cleanly.");
  } finally {
    await client.close();
  }
}

runSeed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
