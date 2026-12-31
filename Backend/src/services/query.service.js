const Chunk = require('../models/Chunk')
const Video = require('../models/Video')

const {generateEmbedding} = require('./embedding.service')
const cosineSimilarity = require('../utils/cosineSimilarity')

async function searchQuery(playlistId, queryText, topK = 3){
    const queryEmbedding =  await generateEmbedding(queryText);

    const chunks = await Chunk.find({playlist: playlistId}).populate('video');

    if(!chunks.length){
        throw new Error('No chunks found for the playlist');
    }

    const scoredChunks = chunks.map(chunk => ({
        videoId : chunk.video.videoId,
        videoTitle: chunk.video.title,
        text : chunk.text,
        startTime : chunk.startTime,
        similarity : cosineSimilarity(queryEmbedding, chunk.embedding)
    }));


    scoredChunks.sort((a, b) => b.similarity - a.similarity);

    return scoredChunks.slice(0, topK);
}

module.exports = {searchQuery};