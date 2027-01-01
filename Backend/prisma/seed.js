const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: "City Break", description: "Short trips to vibrant cities and historic capitals" },
  { name: "Beach & Resort", description: "Coastal holidays, resorts, and relaxation" },
  { name: "Luxury Escape", description: "Five-star hotels, VIP experiences, and premium service" },
  { name: "Adventure", description: "Exploration, nature, mountains, and active experiences" },
  { name: "Cultural", description: "Cultural heritage, museums, and local gastronomy" }
];

const DESTINATIONS = [
  // Europe & Mediterranean
  {
    name: "Paris",
    country: "France",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1200&q=80",
    description: "The City of Light, renowned for art, architecture, and gastronomy.",
    airport: "CDG",
    airline: "Air France",
    codePrefix: "AF",
    basePrice: 520,
    hotelPrefix: "Hotel Lumiere"
  },
  {
    name: "Rome",
    country: "Italy",
    region: "Cultural",
    imageUrl: "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80",
    description: "Ancient history, iconic squares, and exceptional Italian cuisine.",
    airport: "FCO",
    airline: "ITA Airways",
    codePrefix: "AZ",
    basePrice: 430,
    hotelPrefix: "Hotel Colosseo"
  },
  {
    name: "Barcelona",
    country: "Spain",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    description: "Gaudi architecture, lively boulevards, and Mediterranean beaches.",
    airport: "BCN",
    airline: "Vueling",
    codePrefix: "VY",
    basePrice: 470,
    hotelPrefix: "Hotel Diagonal"
  },
  {
    name: "Istanbul",
    country: "Turkey",
    region: "Cultural",
    imageUrl: "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=1200&q=80",
    description: "A bridge between Europe and Asia, with markets, mosques, and the Bosphorus.",
    airport: "IST",
    airline: "Turkish Airlines",
    codePrefix: "TK",
    basePrice: 360,
    hotelPrefix: "Bosphorus Palace"
  },
  {
    name: "Antalya",
    country: "Turkey",
    region: "Beach & Resort",
    imageUrl: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
    description: "All-inclusive resorts and pristine coastline on the Turkish Riviera.",
    airport: "AYT",
    airline: "SunExpress",
    codePrefix: "XQ",
    basePrice: 490,
    hotelPrefix: "Lara Beach Resort"
  },
  {
    name: "Santorini",
    country: "Greece",
    region: "Luxury Escape",
    imageUrl: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80",
    description: "Iconic caldera views, unforgettable sunsets, and whitewashed villas.",
    airport: "JTR",
    airline: "Aegean Airlines",
    codePrefix: "A3",
    basePrice: 740,
    hotelPrefix: "Caldera View Suites"
  },
  {
    name: "Athens",
    country: "Greece",
    region: "Cultural",
    imageUrl: "https://images.unsplash.com/photo-1555993539-1732b0258235?auto=format&fit=crop&w=1200&q=80",
    description: "The Acropolis, the Plaka district, and ancient Greek heritage.",
    airport: "ATH",
    airline: "Aegean Airlines",
    codePrefix: "A3",
    basePrice: 390,
    hotelPrefix: "Acropolis Grand"
  },
  {
    name: "Amsterdam",
    country: "Netherlands",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1534351590666-13e3e96b5017?auto=format&fit=crop&w=1200&q=80",
    description: "Historic canals, world-class museums, and a modern European atmosphere.",
    airport: "AMS",
    airline: "KLM",
    codePrefix: "KL",
    basePrice: 540,
    hotelPrefix: "Canal House Hotel"
  },
  {
    name: "London",
    country: "United Kingdom",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1200&q=80",
    description: "A historic capital with iconic landmarks, theatres, and renowned museums.",
    airport: "LHR",
    airline: "British Airways",
    codePrefix: "BA",
    basePrice: 610,
    hotelPrefix: "Thames Royal Hotel"
  },
  {
    name: "Vienna",
    country: "Austria",
    region: "Cultural",
    imageUrl: "https://images.unsplash.com/photo-1516550893923-42d28e5677af?auto=format&fit=crop&w=1200&q=80",
    description: "Imperial palaces, classical music, and traditional coffeehouses.",
    airport: "VIE",
    airline: "Austrian Airlines",
    codePrefix: "OS",
    basePrice: 440,
    hotelPrefix: "Imperial Ring Hotel"
  },
  {
    name: "Prague",
    country: "Czech Republic",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1541849546-216549ae216d?auto=format&fit=crop&w=1200&q=80",
    description: "A fairytale city with castles, bridges, and Gothic architecture.",
    airport: "PRG",
    airline: "Czech Airlines",
    codePrefix: "OK",
    basePrice: 380,
    hotelPrefix: "Vltava Heritage"
  },
  {
    name: "Lisbon",
    country: "Portugal",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1585208798174-6cedd86e019a?auto=format&fit=crop&w=1200&q=80",
    description: "Hilly streets, historic yellow trams, ocean views, and fresh cuisine.",
    airport: "LIS",
    airline: "TAP Air Portugal",
    codePrefix: "TP",
    basePrice: 495,
    hotelPrefix: "Alfama Terrace"
  },
  {
    name: "Milan",
    country: "Italy",
    region: "City Break",
    imageUrl: "milann.jpg",
    description: "A global capital of fashion and design, centered around the Duomo.",
    airport: "MXP",
    airline: "EasyJet",
    codePrefix: "U2",
    basePrice: 410,
    hotelPrefix: "Duomo Central Hotel"
  },
  {
    name: "Zurich",
    country: "Switzerland",
    region: "Adventure",
    imageUrl: "zurich-where.jpg",
    description: "A beautiful lake, polished city life, and easy access to the Alps.",
    airport: "ZRH",
    airline: "SWISS",
    codePrefix: "LX",
    basePrice: 690,
    hotelPrefix: "Limmat Lake Hotel"
  },
  {
    name: "Saranda",
    country: "Albania",
    region: "Beach & Resort",
    imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80",
    description: "The Albanian Riviera, with clear waters and beaches near Ksamil.",
    airport: "TIA",
    airline: "Air Albania",
    codePrefix: "ZB",
    basePrice: 310,
    hotelPrefix: "Ionian Breeze Hotel"
  },
  {
    name: "Bodrum",
    country: "Turkey",
    region: "Beach & Resort",
    imageUrl: "https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1200&q=80",
    description: "Yacht-filled bays, elegant resorts, and lively nightlife.",
    airport: "BJV",
    airline: "Pegasus",
    codePrefix: "PC",
    basePrice: 530,
    hotelPrefix: "Aegean Marina Resort"
  },

  // Middle East, Africa, Asia & Americas
  {
    name: "Dubai",
    country: "United Arab Emirates",
    region: "Luxury Escape",
    imageUrl: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=1200&q=80",
    description: "Iconic skyscrapers, luxury shopping, desert adventures, and five-star resorts.",
    airport: "DXB",
    airline: "Emirates",
    codePrefix: "EK",
    basePrice: 890,
    hotelPrefix: "Marina Skyline Hotel"
  },
  {
    name: "Abu Dhabi",
    country: "United Arab Emirates",
    region: "Luxury Escape",
    imageUrl: "https://images.unsplash.com/photo-1518684079-3c830dcef090?auto=format&fit=crop&w=1200&q=80",
    description: "Monumental architecture, private islands, and tranquil waterfronts.",
    airport: "AUH",
    airline: "Etihad Airways",
    codePrefix: "EY",
    basePrice: 840,
    hotelPrefix: "Corniche Pearl Resort"
  },
  {
    name: "Sharm el-Sheikh",
    country: "Egypt",
    region: "Beach & Resort",
    imageUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1200&q=80",
    description: "Red Sea beaches, coral reefs, and all-inclusive resorts.",
    airport: "SSH",
    airline: "EgyptAir",
    codePrefix: "MS",
    basePrice: 560,
    hotelPrefix: "Red Sea Coral Resort"
  },
  {
    name: "Maldives",
    country: "Maldives",
    region: "Luxury Escape",
    imageUrl: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80",
    description: "Overwater villas, white sand, and exceptional privacy.",
    airport: "MLE",
    airline: "Qatar Airways",
    codePrefix: "QR",
    basePrice: 1490,
    hotelPrefix: "Lagoon Water Villas"
  },
  {
    name: "Bali",
    country: "Indonesia",
    region: "Adventure",
    imageUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
    description: "Rice terraces, temples, waterfalls, and tropical villas.",
    airport: "DPS",
    airline: "Singapore Airlines",
    codePrefix: "SQ",
    basePrice: 1180,
    hotelPrefix: "Ubud Jungle Sanctuary"
  },
  {
    name: "Phuket",
    country: "Thailand",
    region: "Beach & Resort",
    imageUrl: "https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=1200&q=80",
    description: "Tropical islands, palm-lined beaches, and vibrant Asian cuisine.",
    airport: "HKT",
    airline: "Thai Airways",
    codePrefix: "TG",
    basePrice: 1090,
    hotelPrefix: "Andaman Sunset Resort"
  },
  {
    name: "Tokyo",
    country: "Japan",
    region: "Adventure",
    imageUrl: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=1200&q=80",
    description: "Technology, tradition, neon districts, and distinctive cuisine.",
    airport: "HND",
    airline: "ANA",
    codePrefix: "NH",
    basePrice: 1320,
    hotelPrefix: "Shinjuku Sky Hotel"
  },
  {
    name: "New York",
    country: "United States",
    region: "City Break",
    imageUrl: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=1200&q=80",
    description: "Manhattan, Broadway, Central Park, and an unmatched city rhythm.",
    airport: "JFK",
    airline: "Delta Air Lines",
    codePrefix: "DL",
    basePrice: 1120,
    hotelPrefix: "Midtown Grand Suites"
  }
];

const LEGACY_DESTINATION_NAMES = {
  Paris: ["Paris"],
  Rome: ["Romë"],
  Barcelona: ["Barcelona"],
  Istanbul: ["Stamboll"],
  Antalya: ["Antalia"],
  Santorini: ["Santorini"],
  Athens: ["Athinë"],
  Amsterdam: ["Amsterdam"],
  London: ["Londër"],
  Vienna: ["Vjenë"],
  Prague: ["Pragë"],
  Lisbon: ["Lisbonë"],
  Milan: ["Milano"],
  Zurich: ["Cyrih"],
  Saranda: ["Sarandë"],
  Bodrum: ["Bodrum"],
  Dubai: ["Dubai"],
  "Abu Dhabi": ["Abu Dhabi"],
  "Sharm el-Sheikh": ["Sharm el-Sheikh"],
  Maldives: ["Maldive"],
  Bali: ["Bali"],
  Phuket: ["Phuket"],
  Tokyo: ["Tokio"],
  "New York": ["New York"]
};

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function main() {
  console.log("Seeding categories...");
  const categoryMap = new Map();

  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { name: cat.name },
      update: { description: cat.description },
      create: cat
    });
    categoryMap.set(cat.name, record.id);
  }

  const baseStart = new Date("2027-02-15T08:00:00.000Z");
  let createdDestinations = 0;
  let createdPackages = 0;

  for (let i = 0; i < DESTINATIONS.length; i++) {
    const destData = DESTINATIONS[i];
    const categoryId = categoryMap.get(destData.region) ?? null;

    const legacyNames = LEGACY_DESTINATION_NAMES[destData.name] || [destData.name];
    let destination = await prisma.destination.findFirst({
      where: {
        OR: [
          { name: destData.name, country: destData.country },
          ...legacyNames.map((name) => ({ name }))
        ]
      }
    });

    if (!destination) {
      destination = await prisma.destination.create({
        data: {
          name: destData.name,
          country: destData.country,
          description: destData.description,
          imageUrl: destData.imageUrl
        }
      });
      createdDestinations++;
    } else {
      destination = await prisma.destination.update({
        where: { id: destination.id },
        data: {
          name: destData.name,
          country: destData.country,
          imageUrl: destData.imageUrl,
          description: destData.description
        }
      });
    }

    const packageVariants = [
      {
        suffix: "Standard (4 Nights)",
        durationDays: 5,
        priceMultiplier: 1,
        availableSeats: 16,
        hotelStarsLabel: "4★",
        nightlyPrice: Math.round(destData.basePrice * 0.22),
        rooms: 12,
        dayOffset: i * 4
      },
      {
        suffix: "Premium & Spa (6 Nights)",
        durationDays: 7,
        priceMultiplier: 1.38,
        availableSeats: 10,
        hotelStarsLabel: "5★",
        nightlyPrice: Math.round(destData.basePrice * 0.34),
        rooms: 8,
        dayOffset: i * 4 + 14
      }
    ];

    for (let v = 0; v < packageVariants.length; v++) {
      const variant = packageVariants[v];
      const title = `${destData.name} - ${variant.suffix}`;

      const startDate = addDays(baseStart, variant.dayOffset);
      const endDate = addDays(startDate, variant.durationDays);
      const totalPrice = Number((destData.basePrice * variant.priceMultiplier).toFixed(2));
      const flightNumber = `${destData.codePrefix}${100 + i * 10 + v}`;
      const description = `${destData.description} Package with round-trip flights and ${variant.hotelStarsLabel} accommodation.`;
      const hotelName = `${destData.hotelPrefix} ${variant.hotelStarsLabel}`;
      const hotelAddress = `City Center / Main District, ${destData.name}`;

      const existingPkg = await prisma.package.findFirst({
        where: {
          destinationId: destination.id,
          OR: [
            { title },
            { durationDays: variant.durationDays }
          ]
        }
      });

      if (existingPkg) {
        await prisma.package.update({
          where: { id: existingPkg.id },
          data: {
            title,
            description,
            durationDays: variant.durationDays,
            price: totalPrice,
            startDate,
            endDate,
            availableSeats: variant.availableSeats,
            categoryId
          }
        });
        await prisma.hotel.updateMany({
          where: { packageId: existingPkg.id },
          data: {
            name: hotelName,
            city: destData.name,
            address: hotelAddress,
            nightlyPrice: variant.nightlyPrice,
            availableRooms: variant.rooms
          }
        });
        continue;
      }

      await prisma.package.create({
        data: {
          title,
          description,
          durationDays: variant.durationDays,
          price: totalPrice,
          startDate,
          endDate,
          availableSeats: variant.availableSeats,
          destinationId: destination.id,
          categoryId,
          hotels: {
            create: [
              {
                name: hotelName,
                city: destData.name,
                address: hotelAddress,
                nightlyPrice: variant.nightlyPrice,
                availableRooms: variant.rooms
              }
            ]
          },
          flights: {
            create: [
              {
                airline: destData.airline,
                flightNumber,
                departureAirport: "PRN",
                arrivalAirport: destData.airport,
                departureTime: new Date(startDate.getTime() + 6 * 3600 * 1000),
                arrivalTime: new Date(startDate.getTime() + 10 * 3600 * 1000)
              }
            ]
          }
        }
      });

      createdPackages++;
    }
  }

  console.log(
    `Seeding complete! New destinations: ${createdDestinations}, new packages: ${createdPackages}.`
  );
}

main()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });