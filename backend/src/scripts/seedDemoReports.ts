/**
 * Idempotent demo reports for local Home feed / map testing.
 *
 * Usage:
 *   npm run seed:demo-reports
 *   npm run seed:demo-reports -- --force   # remove existing demo rows, then re-seed
 *
 * Env (optional):
 *   DEMO_SEED_LAT, DEMO_SEED_LNG — center point for GeoJSON (default ~ Mumbai)
 *   MONGODB_URI — same as backend
 */
import mongoose from "mongoose";
import dotenv from "dotenv";
import Report from "../models/Report";
import User from "../models/User";

dotenv.config();

const DEMO_EMAIL = "civicpulse-demo@seed.local";

const args = process.argv.slice(2);
const force = args.includes("--force");

const lat0 = parseFloat(process.env.DEMO_SEED_LAT || "19.076");
const lng0 = parseFloat(process.env.DEMO_SEED_LNG || "72.8777");

type DemoRow = {
  title: string;
  description: string;
  address: string;
  dLat: number;
  dLng: number;
  severity: "Low" | "Medium" | "High" | "Critical";
  status: "Pending" | "In Progress" | "Resolved";
  category: string;
  imageSeed: string;
};

const DEMOS: DemoRow[] = [
  {
    title: "Broken footpath tiles near bus stop",
    description:
      "Several tiles are loose and uneven after the monsoon. Elderly commuters risk tripping during rush hour.",
    address: "Main Street bus bay, Sector 1",
    dLat: 0.004,
    dLng: -0.003,
    severity: "Medium",
    status: "Pending",
    category: "Infrastructure",
    imageSeed: "cp-demo-1",
  },
  {
    title: "Streetlight out for three nights",
    description:
      "Lamp post ID roughly 12B is completely dark. Alley behind the market is unsafe after 7pm.",
    address: "Market rear lane, Block B",
    dLat: -0.002,
    dLng: 0.005,
    severity: "High",
    status: "In Progress",
    category: "Streetlight",
    imageSeed: "cp-demo-2",
  },
  {
    title: "Overflowing garbage bins",
    description:
      "Municipal bins not emptied for two days. Waste is spilling onto the footpath and attracting strays.",
    address: "Park entrance, East side",
    dLat: 0.001,
    dLng: 0.004,
    severity: "Low",
    status: "Pending",
    category: "Garbage",
    imageSeed: "cp-demo-3",
  },
  {
    title: "Blocked storm drain",
    description:
      "Grate is clogged with debris; last rain caused ankle-deep water on the crossing.",
    address: "Junction of 4th Cross and Ring Road",
    dLat: -0.005,
    dLng: -0.002,
    severity: "Critical",
    status: "Pending",
    category: "Drainage",
    imageSeed: "cp-demo-4",
  },
  {
    title: "Pothole widening on service road",
    description:
      "Roughly 40cm across and getting deeper. Two-wheelers swerve into traffic to avoid it.",
    address: "Service road before highway ramp",
    dLat: 0.003,
    dLng: 0.002,
    severity: "Medium",
    status: "Resolved",
    category: "Infrastructure",
    imageSeed: "cp-demo-5",
  },
  {
    title: "Damaged playground fence",
    description:
      "Sharp exposed wire where kids enter the park. Temporary tape missing since weekend.",
    address: "Neighborhood playground, North gate",
    dLat: -0.003,
    dLng: 0.006,
    severity: "Low",
    status: "Pending",
    category: "Parks",
    imageSeed: "cp-demo-6",
  },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri?.trim()) {
    console.error("MONGODB_URI is not set.");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("Connected to MongoDB");

  if (force) {
    const del = await Report.deleteMany({ isDemoSeed: true });
    console.log(`Removed ${del.deletedCount} existing demo report(s).`);
  } else {
    const existing = await Report.countDocuments({ isDemoSeed: true });
    if (existing > 0) {
      console.log(
        `Skip: ${existing} demo report(s) already exist. Use --force to replace.`
      );
      await mongoose.disconnect();
      process.exit(0);
    }
  }

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      fullName: "Demo Reporter",
      email: DEMO_EMAIL,
      password: "DemoSeed123!",
      role: "user",
      isVerified: true,
    });
    console.log(`Created seed user ${DEMO_EMAIL} (password: DemoSeed123!)`);
  } else {
    console.log(`Using existing seed user ${DEMO_EMAIL}`);
  }

  const userId = user._id;

  for (const d of DEMOS) {
    const lat = lat0 + d.dLat;
    const lng = lng0 + d.dLng;
    const imageUrl = `https://picsum.photos/seed/${d.imageSeed}/640/480`;

    await Report.create({
      title: d.title,
      description: d.description,
      imageUrl,
      imagePublicId: d.imageSeed,
      location: {
        address: d.address,
        coordinates: {
          type: "Point",
          coordinates: [lng, lat],
        },
      },
      severity: d.severity,
      status: d.status,
      category: d.category,
      reportedBy: userId,
      upvotes: [],
      downvotes: [],
      aiVerificationStatus: "pending",
      isDemoSeed: true,
      statusHistory: [
        {
          status: d.status,
          comment: "Seeded demo report for UI testing",
          updatedBy: userId,
          updatedAt: new Date(),
        },
      ],
      viewCount: 0,
    });
  }

  console.log(`Inserted ${DEMOS.length} demo reports.`);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
