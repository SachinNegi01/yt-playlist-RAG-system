require('dotenv').config();

const {processPlaylist} = require('./src/services/videoProcessor.service')

async function test(){
    const playlistUrl = "https://www.youtube.com/playlist?list=PLsuhejYkZ347SSZIRO-bh5t0aiDl5lNO5";
    const playlistId = playlistUrl.match(/[?&]list=([^&]+)/)[1];

    const results = await processPlaylist(playlistId);

    console.log('\n Total chunks with embedding: ', results.length);
    console.log('\n Samle Chunk: ', {
        videoTitle: results[0].videoTitle,
        text : results[0].text.substring(0, 100) +  '....',
        startTime : results[0].startTime,
        embeddingLength : results[0].embedding.length
    });
}

test();