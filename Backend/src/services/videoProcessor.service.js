const {fetchtranscript} = require('./videoTranscript.service')
const {chunkTranscript} = require('./videochunking.service')

async function videoProcess(videoId){
    const rawTranscript = await fetchtranscript(videoId);
    const chunks = await chunkTranscript(rawTranscript);

    return chunks;
}

module.exports = {videoProcess};