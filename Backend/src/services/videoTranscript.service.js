const youtubeTranscipt = require('youtube-transcript')

async function fetchTranscript(videoId){
    try{
        const transcript = await youtubeTranscipt.fetchTranscript(videoId)
        return transcript;
    }
    catch (error){
        throw new Error (`Transcrit failed to fetch for video ${videoId}: ${error.message}`)
    }
    

}

module.exports = {fetchTranscript};