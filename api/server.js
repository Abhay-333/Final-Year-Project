require("dotenv").config();
const app = require("./src/app");
const connectToDb = require("./src/config/dbConnect");

const PORT = process.env.PORT || 8080;

connectToDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API listening on ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server", error);
    process.exit(1);
  });
