const {fetchTranscript} = require('./videoTranscript.service')
const {chunkTranscript} = require('./videochunking.service')
const {fetchPlaylistVideos} = require('./youtube.service')
const {generateEmbedding} = require('./embedding.service');


const Playlist = require('../models/Playlist')
const Video = require('../models/Video')
const Chunk = require('../models/Chunk')

async function processPlaylist(playlistUrl, playlistId){

    let playlistDoc = await Playlist.findOne({playlistId}); // checking if the playlist already exixt in the mongoDB

    if(playlistDoc){
        console.log("...............Playlist already in the database..............."); // if it exixst it simly returns that data and no need to proces further.. 
        return playlistDoc;
    }

    playlistDoc = await Playlist.create({
        playlistId,
        url : playlistUrl,
        title: 'Untitled Playlist'
    }) //create a new playlist doc is not found in the database




    const videos = await fetchPlaylistVideos(playlistId);

    console.log(`.............Fetched playlist videos containing ${videos.length} videos.............`)

    // const allChunkWithEmbeddings = []

    for (const video of videos){
        try{
            console.log(`................Processing video - < ${video.title} > now................`);

            const videoDoc = await Video.create({
                playlist : playlistDoc._id,
                videoId : video.videoId,
                title: video.title
            });  //video do c created for the each video in the playlist


            const rawTranscript = await fetchTranscript(video.videoId);
            const chunks = chunkTranscript(rawTranscript);
            
            
            console.log("....................generating embedding..................")
            for (const chunk of chunks){
                const embedding = await generateEmbedding(chunk.text);
                
                await Chunk.create({
                    video: videoDoc._id,
                    playlist: playlistDoc._id,
                    text: chunk.text,
                    startTime: chunk.startTime,
                    endTime: chunk.endTime,
                    embedding: embedding
                });   //saving the chunkes immediatly so that it dont accumulate in the RAM ......
                
                
                
                // ------------------------below was the code during checking the embeddig phase--------------------
                // allChunkWithEmbeddings.push({
                //     videoId: video.videoId,
                //     videoTitle: video.title,
                //     text : chunk.text,
                //     startTime: chunk.startTime,
                //     endTime: chunk.endTime,
                //     embedding: embedding

                // });

            }

            console.log(` ...................${chunks.length} chunks processed and saved.......................`)
        } catch (error) {
            console.log(`...................failed to process video : ${error.message}....................`);
        }
    } 

    return playlistDoc;

}

module.exports = {processPlaylist};