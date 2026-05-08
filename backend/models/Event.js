const mongoose = require("mongoose");

const EventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    venue: { type: String, required: true },
    category: {
      type: String,
      enum: ["Tech", "Music", "Business", "Art & Culture", "Workshop", "Other"],
      default: "Other",
    },
    capacity: { type: Number, required: true, min: 1 },
    price: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["upcoming", "live", "past"],
      default: "upcoming",
    },
    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    attendees: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        registeredAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

EventSchema.virtual("registeredCount").get(function () {
  return this.attendees.length;
});
EventSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Event", EventSchema);
