const {fetchTranscript} = require('./videoTranscript.service')
const {chunkTranscript} = require('./videochunking.service')
const {fetchPlaylistVideos} = require('./youtube.service')
const {generateEmbedding} = require('./embedding.service');

async function processPlaylist(playlistId){
    const videos = await fetchPlaylistVideos(playlistId);
    // console.log(videos);

    console.log(`.............Fetched playlist videos containing ${videos.length} videos.............`)

    const allChunkWithEmbeddings = []

    for (const video of videos){
        try{
            console.log(`................Processing video - < ${video.title} > now................`);
            const rawTranscript = await fetchTranscript(video.videoId);
            const chunks = chunkTranscript(rawTranscript);
            
            
            console.log("....................generating embedding..................")
            for (const chunk of chunks){
                const embedding = await generateEmbedding(chunk.text);
                allChunkWithEmbeddings.push({
                    videoId: video.videoId,
                    videoTitle: video.title,
                    text : chunk.text,
                    startTime: chunk.startTime,
                    endTime: chunk.endTime,
                    embedding: embedding

                });

            }

            console.log(` ...................${chunks.length} chunks processed.......................`)
        } catch (error) {
            console.log(`...................failed to process video : ${error.message}....................`);
        }
    } 

    return allChunkWithEmbeddings;

}

module.exports = {processPlaylist};