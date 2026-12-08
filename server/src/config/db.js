import mongoose from 'mongoose';
import dns from 'dns';
import config from './config.js';

// Resolve SRV records reliably on Windows across various ISPs/networks
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Ignore if custom DNS cannot be set
}

// Never hang requests for 10 seconds waiting for a disconnected DB
mongoose.set('bufferCommands', false);

export const connectDB = async () => {
  const uri = config.MONGO_URI || process.env.MONGO_URI || process.env.DB_URI || 'mongodb://127.0.0.1:27017/sahayak';

  try {
    console.log('Connecting to MongoDB...');
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Do not block server startup if offline
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`⚠️ MongoDB Connection Warning: ${error.message}`);
    console.log('ℹ️ Running with in-memory resilient data store (Demo Mode active).');
  }
};

export default connectDB;
