import dotenv from "dotenv";

dotenv.config({ path: "server/.env" });

const { default: app } = await import("./src/app.js");
const { default: connectDB } = await import("./src/config/database.js");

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