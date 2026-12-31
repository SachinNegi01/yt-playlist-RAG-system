require('dotenv').config();
const ConnectDB = require('./src/db/db');
const { processPlaylist } = require('./src/services/videoProcessor.service');

async function test() {
  await ConnectDB(); // DB connect karo pehle

  const playlistUrl = "https://www.youtube.com/playlist?list=PLsuhejYkZ347SSZIRO-bh5t0aiDl5lNO5";
  const playlistId = playlistUrl.match(/[?&]list=([^&]+)/)[1];

  const result = await processPlaylist(playlistUrl, playlistId);
  console.log('\nPlaylist processed:', result);

  process.exit(0); // script khatam karne ke liye (warna DB connection khuli rahegi, terminal hang ho sakta hai)
}

test();