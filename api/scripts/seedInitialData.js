require("dotenv").config();
const connectToDb = require("../src/config/dbConnect");
const { seedAdmin } = require("./seedAdmin");
const { seedDemoData } = require("./seedDemoData");

async function seedInitialData() {
  await connectToDb();

  console.log("Seeding initial admin account...");
  await seedAdmin({ skipConnect: true });

  console.log("Seeding initial student demo data...");
  await seedDemoData({ skipConnect: true });

  console.log("");
  console.log("Initial data is ready.");
  console.log("Admin login:");
  console.log("  email: admin@ssp.local");
  console.log("  password: Admin@123456");
  console.log("Student login:");
  console.log("  email: demo.student1@ssp.local");
  console.log("  password: Demo@123456");
}

seedInitialData()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Failed to seed initial data", error);
    process.exit(1);
  });
