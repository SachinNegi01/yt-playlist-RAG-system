// test-query.js (root mein, temporary)
require('dotenv').config();
const ConnectDB = require('./src/db/db');
const { searchQuery } = require('./src/services/query.service');

async function test() {
  await ConnectDB();

  const playlistId = '6b34a251defaf9bfe55d69d2'; 

  const results = await searchQuery(playlistId, 'talking about a hobby', 3);

  console.log('Top matches:');
  results.forEach((r, i) => {
    console.log(`\n${i + 1}. Video: ${r.videoTitle}`);
    console.log(`   Timestamp: ${r.startTime}s`);
    console.log(`   Similarity: ${r.similarity.toFixed(4)}`);
    console.log(`   Text: ${r.text.substring(0, 100)}...`);
  });

  process.exit(0);
}

test();