const mongoose = require('mongoose')

async function ConnectDB(){
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Database Connected Successfully");
    } catch (err) {
        console.log('DB connection failed: ', err);
    }
}

module.exports = ConnectDB