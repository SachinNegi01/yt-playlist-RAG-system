// test-chunking.js (root mein, temporary)
const { fetchTranscript } = require('./src/services/videoTranscript.service');
const { chunkTranscript } = require('./src/services/videochunking.service');

async function test() {
  const videoId = 'https://youtu.be/AqLPujPSFbs'; 

  const rawTranscript = await fetchTranscript(videoId);
  console.log('Raw transcript segments:', rawTranscript.length);

  const chunks = chunkTranscript(rawTranscript, 30); 
  console.log('Total chunks:', chunks.length);
  console.log('First chunk:', chunks[0]);
  console.log('Second chunk:', chunks[1]);
}

test();