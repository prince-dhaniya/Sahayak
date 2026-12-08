import config from './config/config.js';
import app from './app/app.js';
import { connectDB } from './config/db.js';
import mongoose from 'mongoose';
import { User } from './models/user.model.js';
import { Helper } from './models/helper.model.js';

await connectDB();

// Clean up any legacy demo workers from MongoDB so only real accounts remain
if (mongoose.connection.readyState === 1) {
  try {
    const demoUsers = await User.find({ email: /@(example\.com|test\.local)$/i });
    if (demoUsers.length > 0) {
      const demoIds = demoUsers.map((u) => u._id);
      await Helper.deleteMany({ userId: { $in: demoIds } });
      await User.deleteMany({ _id: { $in: demoIds } });
      console.log(`Removed ${demoUsers.length} legacy demo worker accounts from MongoDB.`);
    }
  } catch (err) {
    console.log(err);
  }
}

const PORT = config.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
