const mongoose = require("mongoose");
const mongoURI = process.env.MONGO_URI;

if (!mongoURI) {
  console.error("Please Check environment file");
  process.exit(1);
}

const connectDb = async () => {
  try {
    await mongoose.connect(mongoURI, { serverSelectionTimeoutMS: 5000 });
    console.log("connected successfully");
  } catch (error) {
    console.error("connection error", error); // Print the actual error
    process.exit(1);
  }
};

module.exports = { connectDb };
