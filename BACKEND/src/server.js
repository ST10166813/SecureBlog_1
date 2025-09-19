// server.js
const fs = require("fs");
const https = require("https");
const mongoose = require("mongoose");
const helmet = require("helmet");
const express = require("express");
require("dotenv").config();

const app = require("./app"); // your main app (routes + middleware)

// --- Security setup only for the server context ---
// Parse CSP violation reports (Browsers POST with application/csp-report)
app.use(express.json({ type: ["application/json", "application/csp-report"] }));

// Baseline Helmet headers
app.use(helmet());

// Content Security Policy
const cspDirectives = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "https://apis.google.com"], // allow Google APIs if needed
  styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  imgSrc: ["'self'", "data:"],
  fontSrc: ["'self'", "https://fonts.gstatic.com"],
  connectSrc: ["'self'", "http://localhost:5000"], // adjust for your API/DB
  frameAncestors: ["'none'"],
  upgradeInsecureRequests: [],
};

const cors = require('cors');

app.use(cors({
  origin: ['https://localhost:5173', 'http://localhost:5173'], // allow both http & https
  credentials: true
}));

app.use(
  helmet.contentSecurityPolicy({
    useDefaults: true,
    directives: {
      ...cspDirectives,
      "report-uri": ["/csp-report"],
    },
    reportOnly: process.env.NODE_ENV !== "production", // dev = report-only
  })
);

// CSP violation endpoint
app.post("/csp-report", (req, res) => {
  console.log("CSP Violation Report:", JSON.stringify(req.body, null, 2));
  res.sendStatus(204);
});

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// --- SSL + Mongo Setup ---
const PORT = process.env.PORT || 5000;

const sslOptions = {
  key: fs.readFileSync("./ssl/privatekey.pem"),
  cert: fs.readFileSync("./ssl/certificate.pem"),
};

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    https.createServer(sslOptions, app).listen(PORT, () => {
      console.log(` Secure server running at https://localhost:${PORT}`);
      console.log(
        `CSP mode: ${
          process.env.NODE_ENV !== "production" ? "REPORT-ONLY (dev)" : "ENFORCED (prod)"
        }`
      );
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
  });
