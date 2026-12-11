import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import contactsRoutes from "./routes/contacts.routes.js";
import alertsRoutes from "./routes/alerts.routes.js";
import userRoutes from "./routes/user.routes.js";
import errorHandler from "./middleware/error.middleware.js";

const app = express();

// Security middleware
app.use(helmet());

// Allow local development and the deployed GitHub Pages origin by default.
// Set CLIENT_URL to a comma-separated list to override this for other deployments.
const defaultOrigins = "http://localhost:5173,http://localhost:5174,https://kumar-kanike.github.io";
const allowedOrigins = (process.env.CLIENT_URL || defaultOrigins)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS: Origin not allowed"));
    }
  },
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: "10kb" }));

// Cookie parser (for token-based auth)
app.use(cookieParser());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/contacts", contactsRoutes);
app.use("/api/alerts", alertsRoutes);
app.use("/api/users", userRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Women Safety API is running",
  });
});

// Unknown API routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Error handler
app.use(errorHandler);

export default app;
