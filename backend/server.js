const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const User = require("./models/User");
const Application = require("./models/Application");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_key";

app.use(cors());
app.use(express.json());

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return res.status(401).json({ error: "Unauthorized: token missing." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

app.get("/", (req, res) => {
  res.json({ status: "OK", message: "Job Application Tracker API is running" });
});

app.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: "Name, email, and password are required." });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message || "Signup failed." });
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isMatch =
      typeof user.comparePassword === "function"
        ? await user.comparePassword(password)
        : user.password === password;

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, {
      expiresIn: "7d",
    });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message || "Login failed." });
  }
});

app.get("/applications", authMiddleware, async (req, res) => {
  try {
    const apps = await Application.find({ userId: req.userId }).sort({
      createdAt: -1,
    });
    res.json(apps);
  } catch (err) {
    res
      .status(500)
      .json({ error: err.message || "Failed to fetch applications." });
  }
});

app.post("/applications", authMiddleware, async (req, res) => {
  try {
    const { company, role, status, location, jobLink, notes } = req.body;

    if (!company || !role) {
      return res
        .status(400)
        .json({ error: "Company and role are required." });
    }

    const created = await Application.create({
      userId: req.userId,
      company: company.trim(),
      role: role.trim(),
      status: status || "Applied",
      location: location ? location.trim() : "",
      jobLink: jobLink ? jobLink.trim() : "",
      notes: notes ? notes.trim() : "",
    });

    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to save application." });
  }
});

app.patch("/applications/:id", authMiddleware, async (req, res) => {
  try {
    const updates = {};

    if (req.body.company !== undefined) {
      const trimmedCompany = String(req.body.company).trim();
      if (!trimmedCompany) {
        return res.status(400).json({ error: "Company name cannot be empty." });
      }
      updates.company = trimmedCompany;
    }

    if (req.body.role !== undefined) {
      const trimmedRole = String(req.body.role).trim();
      if (!trimmedRole) {
        return res.status(400).json({ error: "Role cannot be empty." });
      }
      updates.role = trimmedRole;
    }

    if (req.body.status !== undefined) {
      updates.status = req.body.status;
    }

    if (req.body.location !== undefined) {
      updates.location = String(req.body.location).trim();
    }

    if (req.body.jobLink !== undefined) {
      updates.jobLink = String(req.body.jobLink).trim();
    }

    if (req.body.notes !== undefined) {
      updates.notes = String(req.body.notes).trim();
    }

    const updated = await Application.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ error: "Application not found." });
    }

    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to update application." });
  }
});

app.delete("/applications/:id", authMiddleware, async (req, res) => {
  try {
    const deleted = await Application.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });

    if (!deleted) {
      return res.status(404).json({ error: "Application not found." });
    }

    res.json({ message: "Application deleted successfully.", id: deleted._id });
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to delete application." });
  }
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected.");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
  });