// Import required packages
const express = require('express');   // Express framework for building APIs
const mongoose = require('mongoose'); // Mongoose for MongoDB connection
const cookieParser = require('cookie-parser'); // Needed for CSRF
const csrf = require('csurf');        // CSRF protection middleware
const xss = require('xss');           // Library for sanitizing input (XSS protection)

const app = express();                // Create an Express app

// Middleware
app.use(express.json());              
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static('public'));   

// Connect to local MongoDB
mongoose.connect('mongodb://127.0.0.1:27017/karibu_insecure')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

// Schema
const ReviewSchema = new mongoose.Schema({
  productId: String,
  text: String
});
const Review = mongoose.model('Review', ReviewSchema);

//  Insecure reviews endpoint   

// app.post('/api/reviews', async (req, res) => {
//   const { productId, reviewText } = req.body;
//   await Review.create({
//     productId,
//     text: reviewText // vulnerable: raw input stored
//   });
//   res.json({ success: true });
// });


//  Secure reviews endpoint   

app.post('/api/reviews', async (req, res) => {
  const { productId, reviewText } = req.body;
  const cleanText = xss(reviewText); // sanitize before saving
  await Review.create({
    productId,
    text: cleanText
  });
  res.json({ success: true });
});

//  Returns unsanitized content (frontend must escape with textContent)
app.get('/api/reviews/:productId', async (req, res) => {
  const reviews = await Review.find({ productId: req.params.productId });
  res.json(reviews);
});

//  Enable CSRF protection middleware
const csrfProtection = csrf({ cookie: true });

//  Insecure checkout endpoint 

// app.post('/api/checkout', (req, res) => {
//   res.json({
//     success: true,
//     chargedAmount: req.body.totalPrice
//   });
// });


//  Secure checkout endpoint 
app.post('/api/checkout', csrfProtection, (req, res) => {
  console.log('✅ Valid CSRF token received. Processing checkout...');
  res.json({
    success: true,
    chargedAmount: req.body.totalPrice
  });
});

//  Endpoint to provide CSRF token to frontend
app.get('/api/csrf-token', csrfProtection, (req, res) => {
  res.json({ csrfToken: req.csrfToken() });
});

// Start server
app.listen(3000, () => {
  console.log('App running at http://localhost:3000');
});