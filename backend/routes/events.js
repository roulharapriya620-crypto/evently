const express = require("express");
const router = express.Router();
const { body, validationResult } = require("express-validator");
const Event = require("../models/Event");
const { protect, authorize } = require("../middleware/auth");

// GET all events (public)
router.get("/", async (req, res) => {
  try {
    const { status, category, page = 1, limit = 10 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;

    const total = await Event.countDocuments(filter);
    const events = await Event.find(filter)
      .populate("organizer", "name email")
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({ success: true, total, events });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET single event
router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name email")
      .populate("attendees.user", "name email");
    if (!event)
      return res.status(404).json({ success: false, message: "Not found" });
    res.json({ success: true, event });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE event (organizer)
router.post(
  "/",
  protect,
  authorize("organizer"),
  [
    body("title").notEmpty(),
    body("date").isISO8601(),
    body("venue").notEmpty(),
    body("capacity").isInt({ min: 1 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty())
      return res.status(400).json({ success: false, errors: errors.array() });

    try {
      const event = await Event.create({ ...req.body, organizer: req.user.id });
      res.status(201).json({ success: true, event });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
);

// UPDATE event
router.put("/:id", protect, authorize("organizer"), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event)
      return res.status(404).json({ success: false, message: "Not found" });
    if (event.organizer.toString() !== req.user.id)
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });

    const updated = await Event.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    res.json({ success: true, event: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE event
router.delete("/:id", protect, authorize("organizer"), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event)
      return res.status(404).json({ success: false, message: "Not found" });
    if (event.organizer.toString() !== req.user.id)
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });

    await event.deleteOne();
    res.json({ success: true, message: "Deleted" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// RSVP (attendee)
router.post("/:id/rsvp", protect, authorize("attendee"), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event)
      return res.status(404).json({ success: false, message: "Not found" });
    if (event.attendees.some((a) => a.user.toString() === req.user.id))
      return res
        .status(400)
        .json({ success: false, message: "Already registered" });
    if (event.attendees.length >= event.capacity)
      return res.status(400).json({ success: false, message: "Event full" });

    event.attendees.push({ user: req.user.id });
    await event.save();
    res.json({ success: true, message: "RSVP successful" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
