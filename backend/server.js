require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./db");

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.use("/api", require("./routes/libraryRoutes"));

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
