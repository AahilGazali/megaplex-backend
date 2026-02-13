const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || process.env.DATABASE_URL)
.then(() => {
  console.log('Connected to MongoDB');
  initializeDatabase();
})
.catch((error) => {
  console.error('MongoDB connection error:', error);
  process.exit(1);
});

// Mongoose Schemas
const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  created_at: { type: Date, default: Date.now }
});

const contentSectionSchema = new mongoose.Schema({
  section_key: { type: String, required: true, unique: true },
  title: String,
  content: String,
  updated_at: { type: Date, default: Date.now }
});

const faqSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, required: true },
  order_index: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now }
});

const amenitySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  icon: String,
  order_index: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now }
});

// Models
const Admin = mongoose.model('Admin', adminSchema);
const ContentSection = mongoose.model('ContentSection', contentSectionSchema);
const FAQ = mongoose.model('FAQ', faqSchema);
const Amenity = mongoose.model('Amenity', amenitySchema);

// Initialize database with default data
async function initializeDatabase() {
  try {
    // Initialize default admin user
    const adminExists = await Admin.findOne({ email: 'admin@gmail.com' });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('1234', 10);
      await Admin.create({
        email: 'admin@gmail.com',
        password: hashedPassword
      });
      console.log('Default admin user created');
    }

    // Initialize default content sections
    const defaultSections = [
      { section_key: 'hero_title', title: 'Hero Title', content: 'Welcome to MegaPlex Prime' },
      { section_key: 'hero_subtitle', title: 'Hero Subtitle', content: 'Your Dream Home Awaits' },
      { section_key: 'hero_description', title: 'Hero Description', content: 'Experience luxury living in the heart of the city' },
      { section_key: 'project_overview_title', title: 'Project Overview Title', content: 'Project Overview' },
      { section_key: 'project_overview_content', title: 'Project Overview Content', content: 'MegaPlex Prime is a premium residential development offering world-class amenities and modern architecture.' },
      { section_key: 'connectivity_title', title: 'Connectivity Title', content: 'Nearby Connectivity' },
      { section_key: 'connectivity_content', title: 'Connectivity Content', content: 'Strategically located with easy access to major highways, schools, hospitals, and shopping centers.' },
      { section_key: 'about_title', title: 'About Title', content: 'About Us' },
      { section_key: 'about_content', title: 'About Content', content: 'We are committed to delivering excellence in every aspect of real estate development.' },
      { section_key: 'construction_title', title: 'Construction Title', content: 'Construction Updates' },
    ];

    for (const section of defaultSections) {
      await ContentSection.findOneAndUpdate(
        { section_key: section.section_key },
        section,
        { upsert: true, new: true }
      );
    }

    // Initialize default FAQs if none exist
    const faqCount = await FAQ.countDocuments();
    if (faqCount === 0) {
      const defaultFAQs = [
        { 
          question: 'What makes MegaPlex Prime a trusted name in real estate?', 
          answer: 'We are committed to delivering excellence in every aspect of real estate development with years of experience and a passion for creating exceptional living spaces.',
          order_index: 1
        },
        { 
          question: 'What are the payment plans available?', 
          answer: 'We offer flexible payment plans including down payment options and EMI facilities to suit your needs.',
          order_index: 2
        },
        { 
          question: 'When will the project be completed?', 
          answer: 'The project is scheduled for completion in phases, with the first phase ready by early 2025.',
          order_index: 3
        },
        { 
          question: 'What documents are required for booking?', 
          answer: 'You will need identity proof, address proof, and income documents for the booking process.',
          order_index: 4
        },
        { 
          question: 'Are there any additional charges?', 
          answer: 'All charges are transparent and mentioned in the agreement. No hidden costs.',
          order_index: 5
        },
      ];

      await FAQ.insertMany(defaultFAQs);
      console.log('Default FAQs initialized');
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error);
  }
}

// Admin Login
app.post('/api/admin/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const admin = await Admin.findOne({ email });
    
    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const isValidPassword = await bcrypt.compare(password, admin.password);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    res.json({ success: true, message: 'Login successful' });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all content sections
app.get('/api/content', async (req, res) => {
  try {
    const sections = await ContentSection.find().sort({ section_key: 1 });
    const content = {};
    sections.forEach(section => {
      content[section.section_key] = {
        title: section.title,
        content: section.content
      };
    });
    res.json(content);
  } catch (error) {
    console.error('Error fetching content:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update content section
app.put('/api/content/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { title, content } = req.body;

    await ContentSection.findOneAndUpdate(
      { section_key: key },
      { title, content, updated_at: Date.now() },
      { new: true }
    );

    res.json({ success: true, message: 'Content updated successfully' });
  } catch (error) {
    console.error('Error updating content:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Test endpoint to verify reset route is accessible
app.get('/api/faqs/reset', (req, res) => {
  res.json({ message: 'Reset endpoint is accessible. Use POST to reset FAQs.' });
});

// Reset FAQs to defaults (must be before /api/faqs/:id routes)
app.post('/api/faqs/reset', async (req, res) => {
  try {
    console.log('🔄 Resetting FAQs to defaults...');
    console.log('Request received at /api/faqs/reset');
    
    // Delete all existing FAQs
    const deleteResult = await FAQ.deleteMany({});
    console.log(`Deleted ${deleteResult.deletedCount} existing FAQs`);
    
    // Add default FAQs
    const defaultFAQs = [
      { 
        question: 'What makes MegaPlex Prime a trusted name in real estate?', 
        answer: 'We are committed to delivering excellence in every aspect of real estate development with years of experience and a passion for creating exceptional living spaces.',
        order_index: 1
      },
      { 
        question: 'What are the payment plans available?', 
        answer: 'We offer flexible payment plans including down payment options and EMI facilities to suit your needs.',
        order_index: 2
      },
      { 
        question: 'When will the project be completed?', 
        answer: 'The project is scheduled for completion in phases, with the first phase ready by early 2025.',
        order_index: 3
      },
      { 
        question: 'What documents are required for booking?', 
        answer: 'You will need identity proof, address proof, and income documents for the booking process.',
        order_index: 4
      },
      { 
        question: 'Are there any additional charges?', 
        answer: 'All charges are transparent and mentioned in the agreement. No hidden costs.',
        order_index: 5
      },
    ];

    const createdFAQs = await FAQ.insertMany(defaultFAQs);
    console.log(`✅ Successfully created ${createdFAQs.length} default FAQs`);
    
    res.json({ 
      success: true, 
      message: `Successfully reset to ${createdFAQs.length} default FAQs`, 
      faqs: createdFAQs,
      deletedCount: deleteResult.deletedCount
    });
  } catch (error) {
    console.error('❌ Error resetting FAQs:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Server error: ' + error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Get all FAQs
app.get('/api/faqs', async (req, res) => {
  try {
    const faqs = await FAQ.find().sort({ order_index: 1, created_at: 1 });
    res.json(faqs);
  } catch (error) {
    console.error('Error fetching FAQs:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create FAQ
app.post('/api/faqs', async (req, res) => {
  try {
    const { question, answer, order_index } = req.body;
    const faq = await FAQ.create({
      question,
      answer,
      order_index: order_index || 0
    });
    res.json(faq);
  } catch (error) {
    console.error('Error creating FAQ:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update FAQ
app.put('/api/faqs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { question, answer, order_index } = req.body;
    const faq = await FAQ.findByIdAndUpdate(
      id,
      { question, answer, order_index: order_index || 0 },
      { new: true }
    );
    if (!faq) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    res.json(faq);
  } catch (error) {
    console.error('Error updating FAQ:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete FAQ
app.delete('/api/faqs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const faq = await FAQ.findByIdAndDelete(id);
    if (!faq) {
      return res.status(404).json({ error: 'FAQ not found' });
    }
    console.log('FAQ deleted:', id);
    res.json({ success: true, message: 'FAQ deleted successfully' });
  } catch (error) {
    console.error('Error deleting FAQ:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete all FAQs (for reset)
app.delete('/api/faqs', async (req, res) => {
  try {
    const result = await FAQ.deleteMany({});
    console.log(`Deleted ${result.deletedCount} FAQs`);
    res.json({ success: true, message: `Deleted ${result.deletedCount} FAQs` });
  } catch (error) {
    console.error('Error deleting all FAQs:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all amenities
app.get('/api/amenities', async (req, res) => {
  try {
    const amenities = await Amenity.find().sort({ order_index: 1, created_at: 1 });
    console.log(`Fetched ${amenities.length} amenities from database`);
    res.json(amenities);
  } catch (error) {
    console.error('Error fetching amenities:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create amenity
app.post('/api/amenities', async (req, res) => {
  try {
    const { title, description, icon, order_index } = req.body;
    
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    // Get count before creation to verify it's adding, not replacing
    const countBefore = await Amenity.countDocuments();
    console.log(`Amenities before creation: ${countBefore}`);
    
    const amenity = await Amenity.create({
      title: title.trim(),
      description: description ? description.trim() : '',
      icon: icon || '⭐',
      order_index: order_index || 0
    });
    
    // Get count after creation
    const countAfter = await Amenity.countDocuments();
    console.log(`New amenity created: ${amenity._id}, Title: ${amenity.title}`);
    console.log(`Amenities after creation: ${countAfter} (should be ${countBefore + 1})`);
    
    // Verify all amenities still exist
    const allAmenities = await Amenity.find().sort({ order_index: 1, created_at: 1 });
    console.log(`Total amenities in database: ${allAmenities.length}`);
    
    res.json(amenity);
  } catch (error) {
    console.error('Error creating amenity:', error);
    res.status(500).json({ error: 'Server error: ' + error.message });
  }
});

// Update amenity
app.put('/api/amenities/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, icon, order_index } = req.body;
    const amenity = await Amenity.findByIdAndUpdate(
      id,
      { title, description, icon, order_index: order_index || 0 },
      { new: true }
    );
    if (!amenity) {
      return res.status(404).json({ error: 'Amenity not found' });
    }
    res.json(amenity);
  } catch (error) {
    console.error('Error updating amenity:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete amenity
app.delete('/api/amenities/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const amenity = await Amenity.findByIdAndDelete(id);
    if (!amenity) {
      return res.status(404).json({ error: 'Amenity not found' });
    }
    res.json({ success: true, message: 'Amenity deleted successfully' });
  } catch (error) {
    console.error('Error deleting amenity:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running', database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected' });
});

// Debug endpoint to check amenities
app.get('/api/debug/amenities', async (req, res) => {
  try {
    const count = await Amenity.countDocuments();
    const allAmenities = await Amenity.find().sort({ created_at: 1 });
    res.json({
      count,
      amenities: allAmenities.map(a => ({
        _id: a._id,
        title: a.title,
        icon: a.icon,
        created_at: a.created_at
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
