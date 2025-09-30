import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  name: String,
  phone: String,
  items: [{ name: String, price: Number, quantity: Number }],
  total: Number,
  status: { type: String, default: "pending" },
  paid: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Order", orderSchema);