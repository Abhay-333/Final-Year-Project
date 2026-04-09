require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectToDb = require("../src/config/dbConnect");
const User = require("../src/model/User");

async function seedAdmin({ skipConnect = false } = {}) {
  const name = process.env.ADMIN_NAME || "Platform Admin";
  const email = process.env.ADMIN_EMAIL || "admin@ssp.local";
  const password = process.env.ADMIN_PASSWORD || "Admin@123456";

  if (!skipConnect) {
    await connectToDb();
  }

  const existingAdmin = await User.findOne({ email });

  if (existingAdmin) {
    existingAdmin.name = name;
    existingAdmin.password = await bcrypt.hash(password, 12);
    existingAdmin.role = "admin";
    existingAdmin.isBanned = false;
    existingAdmin.bannedAt = null;
    await existingAdmin.save();
    console.log(`Updated admin user: ${email}`);
    return existingAdmin;
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  await User.create({
    name,
    email,
    password: hashedPassword,
    role: "admin",
    isBanned: false,
  });

  console.log(`Created admin user: ${email}`);
  return email;
}

module.exports = { seedAdmin };

if (require.main === module) {
  seedAdmin()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Failed to seed admin user", error);
      process.exit(1);
    });
}
