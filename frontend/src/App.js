import React, { useState, useEffect } from "react";
import axios from "axios";

const API = process.env.REACT_APP_API_URL;

const menu = [
  { id: 1, name: "6pc Wings", price: 10 },
  { id: 2, name: "6pc Wing Basket", price: 14 },
  { id: 3, name: "3pc Chicken Tenders", price: 8 },
  { id: 4, name: "3pc Chicken Tenders Basket", price: 12 },
  { id: 5, name: "Fries", price: 5 },
  { id: 6, name: "Loaded Fries", price: 8 }
];

function App() {
  const [cart, setCart] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState([]);

  const addToCart = (item) => setCart([...cart, item]);
  const total = cart.reduce((sum, i) => sum + i.price, 0);

  const checkout = async () => {
    if (!name || !phone || cart.length === 0) return alert("Fill details!");
    const res = await axios.post(`${API}/create-checkout-session`, { name, phone, items: cart, total });
    window.location.href = res.data.url;
  };

  const fetchOrders = async () => {
    const res = await axios.get(`${API}/orders`);
    setOrders(res.data);
  };

  useEffect(() => { fetchOrders(); }, []);

  return (
    <div style={{ padding: 20 }}>
      <h1>🍗 SoulSistas Kitchen</h1>
      <h2>Menu</h2>
      {menu.map(item => (
        <div key={item.id}>
          {item.name} – ${item.price}
          <button onClick={() => addToCart(item)}>Add</button>
        </div>
      ))}

      <h2>🛒 Cart</h2>
      {cart.map((item, i) => <div key={i}>{item.name} – ${item.price}</div>)}
      <h3>Total: ${total}</h3>

      <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
      <input placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} />
      <button onClick={checkout}>Checkout & Pay 💳</button>

      <h2>📋 Orders (Kitchen)</h2>
      {orders.map(order => (
        <div key={order._id}>
          <strong>{order.name}</strong> – ${order.total} – {order.status}
          {order.paid && order.status !== "ready" && (
            <button onClick={() => axios.put(`${API}/orders/${order._id}/ready`).then(fetchOrders)}>Mark Ready</button>
          )}
        </div>
      ))}
    </div>
  );
}

export default App;