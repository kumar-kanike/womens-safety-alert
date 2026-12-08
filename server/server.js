import dotenv from "dotenv";

dotenv.config({ path: "server/.env" });

const { default: app } = await import("./src/app.js");
const { default: connectDB } = await import("./src/config/database.js");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
  console.error("Startup failed: JWT_SECRET must be set (16+ characters) in server/.env");
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

try {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
} catch (error) {
  console.error("Server startup failed:", error.message);
  process.exit(1);
}