const express = require('express');
const cors = require('cors');
require("dotenv").config();
const jwt = require("jsonwebtoken");
const bcrypt = require('bcryptjs');

const { MongoClient, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 5000;

const corsOptions = {
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PATCH', 'PUT'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// qiNjG2ftn7RMxLat arnold

// const uri = "mongodb://localhost:27017";
const uri = "mongodb+srv://arnold:mDb10jQ4Aipgyqvi@cluster0.s4ykc77.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

const client = new MongoClient(uri, { useNewUrlParser: true, useUnifiedTopology: true });

async function startServer() {
  try {
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db('Arnold');
    const Customers = db.collection("Customers");
    const Vendors = db.collection("Vendors");

    // -------- CUSTOMER AUTH --------
    app.post('/customer/signup', async (req, res) => {
      try {
        const { name, email, password } = req.body;
        const existingCustomer = await Customers.findOne({ email });
        if (existingCustomer) {
          return res.status(400).json({ message: "Customer email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await Customers.insertOne({ name, email, password: hashedPassword });

        res.status(201).json({ message: "Customer signup successful" });
      } catch {
        res.status(500).json({ message: "Server error" });
      }
    });

    app.post('/customer/login', async (req, res) => {
      try {
        const { email, password } = req.body;
        const customer = await Customers.findOne({ email });
        if (!customer) {
          return res.status(400).json({ message: "Invalid email or password" });
        }

        const isMatch = await bcrypt.compare(password, customer.password);
        if (!isMatch) {
          return res.status(400).json({ message: "Invalid email or password" });
        }

            const token = jwt.sign(
      { id: customer._id, email: customer.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

        res.status(200).json({ 
          token,
          message: { id: customer._id, name: customer.name, email: customer.email }, 
          customer: { id: customer._id, name: customer.name, email: customer.email } 
        });
      } catch {
        res.status(500).json({ message: "Server error" });
      }
    });

    // -------- CUSTOMER PROFILE --------
    app.get('/customer/profile/:id', async (req, res) => {
      try {
        const customer = await Customers.findOne({ _id: new ObjectId(req.params.id) }, { projection: { password: 0 } });
        if (!customer) {
          return res.status(404).json({ message: "Customer not found" });
        }
        res.status(200).json(customer);
      } catch {
        res.status(500).json({ message: "Server error" });
      }
    });

app.put('/profile/:id', async (req, res) => {
  try {
    const { data } = req.body;

    await Customers.updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: data }
    );

    res.status(200).json({ message: "Profile updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});




    // Test route
    app.get('/', (req, res) => {
      res.send('Hello World!');
    });

  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
  }
}

startServer().catch(console.dir);

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
