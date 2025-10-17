// server.js
const express = require('express');
const helmet = require('helmet'); // Added for security
const app = express();

// Middleware
app.use(helmet()); // Secure HTTP headers
app.use(express.json()); // Parse JSON request bodies

// --- In-memory data ---
let products = [
  { id: 1, name: "Laptop", category: "Electronics", price: 85000, stock: 10 },
  { id: 2, name: "Smartphone", category: "Electronics", price: 40000, stock: 25 },
  { id: 3, name: "Headphones", category: "Electronics", price: 3000, stock: 50 },
  { id: 4, name: "Smartwatch", category: "Electronics", price: 8000, stock: 20 },
  { id: 5, name: "Tablet", category: "Electronics", price: 25000, stock: 15 },
  { id: 6, name: "Keyboard", category: "Accessories", price: 1500, stock: 40 },
  { id: 7, name: "Mouse", category: "Accessories", price: 800, stock: 60 },
  { id: 8, name: "External Hard Drive", category: "Electronics", price: 6000, stock: 12 },
  { id: 9, name: "Monitor", category: "Electronics", price: 12000, stock: 8 },
  { id: 10, name: "Printer", category: "Electronics", price: 7000, stock: 5 }
];

let orders = [];
let orderIdCounter = 1;

// Valid order statuses
const VALID_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

// --- Routes ---

// Root route
app.get('/', (req, res) => {
  res.send('🚀 Welcome to the E-Commerce API! Use /products or /orders');
});

// 1. View all products (with optional category filter)
app.get('/products', (req, res) => {
  const { category } = req.query;
  if (category) {
    const filteredProducts = products.filter(p => p.category.toLowerCase() === category.toLowerCase());
    return res.json(filteredProducts);
  }
  res.json(products);
});

// 2. Create a new order
app.post('/orders', (req, res) => {
  const { customerName, items } = req.body;

  // Validate customerName
  if (!customerName || typeof customerName !== 'string' || customerName.trim().length === 0) {
    return res.status(400).json({ error: "Invalid or missing customer name" });
  }

  // Validate items
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Items must be a non-empty array" });
  }

  // Check for duplicate product IDs
  const productIds = items.map(item => item.productId);
  if (new Set(productIds).size !== productIds.length) {
    return res.status(400).json({ error: "Duplicate product IDs in order" });
  }

  // Validate products and stock
  for (let item of items) {
    const { productId, quantity } = item;
    if (!productId || !Number.isInteger(productId) || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: "Invalid product ID or quantity" });
    }
    const product = products.find(p => p.id === productId);
    if (!product) {
      return res.status(400).json({ error: `Product ID ${productId} not found` });
    }
    if (product.stock < quantity) {
      return res.status(400).json({ error: `Insufficient stock for product ID ${productId}` });
    }
  }

  // Deduct stock
  for (let item of items) {
    const product = products.find(p => p.id === item.productId);
    product.stock -= item.quantity;
  }

  const newOrder = {
    id: orderIdCounter++,
    customerName: customerName.trim(),
    items, // Now includes productId and quantity
    status: "Pending"
  };

  orders.push(newOrder);
  res.status(201).json(newOrder);
});

// 3. Get all orders
app.get('/orders', (req, res) => {
  res.json(orders);
});

// 4. Get a single order by ID
app.get('/orders/:id', (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id));
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
});

// 5. Update order status
app.put('/orders/:id/status', (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id));
  if (!order) return res.status(404).json({ error: "Order not found" });

  const { status } = req.body;
  if (!status || typeof status !== 'string') {
    return res.status(400).json({ error: "Status is required and must be a string" });
  }
  if (!VALID_STATUSES.includes(status)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
  }

  order.status = status;
  res.json(order);
});

// 6. Delete an order (restock products)
app.delete('/orders/:id', (req, res) => {
  const orderIndex = orders.findIndex(o => o.id === parseInt(req.params.id));
  if (orderIndex === -1) return res.status(404).json({ error: "Order not found" });

  // Restock items
  const order = orders[orderIndex];
  for (let item of order.items) {
    const product = products.find(p => p.id === item.productId);
    if (product) product.stock += item.quantity;
  }

  orders.splice(orderIndex, 1);
  res.json({ message: "Order deleted successfully and stock updated" });
});

// --- Start server ---
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

// Handle server startup errors
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Please choose another port.`);
  } else {
    console.error('Server startup error:', error);
  }
  process.exit(1);
});