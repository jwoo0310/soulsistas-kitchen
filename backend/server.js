import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import Stripe from "stripe";
import bodyParser from "body-parser";
import twilio from "twilio";
import Order from "./models/Order.js";

dotenv.config();
const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

app.get("/", (req, res) => res.send("SoulSistas Kitchen API Running ✅"));

app.post("/create-checkout-session", async (req, res) => {
  const { name, phone, items, total } = req.body;
  const newOrder = new Order({ name, phone, items, total });
  await newOrder.save();
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    line_items: items.map(item => ({
      price_data: {
        currency: "usd",
        product_data: { name: item.name },
        unit_amount: item.price * 100
      },
      quantity: item.quantity || 1
    })),
    success_url: "http://localhost:3000/success?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: "http://localhost:3000/cancel",
    metadata: { orderId: newOrder._id.toString() }
  });
  res.json({ url: session.url });
});

app.post("/webhook", bodyParser.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.headers["stripe-signature"];
  try {
    const event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const orderId = session.metadata.orderId;
      const order = await Order.findByIdAndUpdate(orderId, { paid: true, status: "paid" }, { new: true });
      const kitchenMsg = `📢 New Paid Order!\n👤 ${order.name} (${order.phone})\n🛒 ${order.items.map(i=>i.name).join(", ")}\n💵 $${order.total}`;
      await client.messages.create({ body: kitchenMsg, from: process.env.TWILIO_PHONE_NUMBER, to: process.env.ADMIN_PHONE_NUMBER });
      const custMsg = `🙏 Thanks ${order.name}! Your SoulSistas Kitchen order has been received & paid.\n💵 Total: $${order.total}\n🍗 We'll text when it's ready!\n📍 Washington Street Pub, Lewisburg WV`;
      await client.messages.create({ body: custMsg, from: process.env.TWILIO_PHONE_NUMBER, to: order.phone });
    }
    res.json({ received: true });
  } catch (err) {
    console.error("❌ Webhook error:", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

app.put("/orders/:id/ready", async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: "ready" }, { new: true });
    if (!order) return res.status(404).json({ error: "Order not found" });
    const readyMsg = `🍴 Hi ${order.name}, your SoulSistas Kitchen order is READY for pickup!\n💵 $${order.total}\n📍 Washington Street Pub, Lewisburg WV 🔥`;
    await client.messages.create({ body: readyMsg, from: process.env.TWILIO_PHONE_NUMBER, to: order.phone });
    res.json({ message: "Order marked as ready & SMS sent", order });
  } catch (err) {
    console.error("❌ Ready SMS error:", err.message);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));