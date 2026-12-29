function chunkTranscript (videoTranscript, chunkDuration = 30){
    const chunks = []
    let currentChunk = {
        text : '',
        startTime : null,
        endTime : null
    };

    for (const segment of videoTranscript){
        const startSec = segment.offset / 1000;
        const endSec = (segment.offset + segment.duration) / 1000;

        if (currentChunk.startTime === null){
            currentChunk.startTime = startSec;
        }

        currentChunk.text += ' ' + segment.text;
        currentChunk.endTime = endSec;

        if (currentChunk.endTime - currentChunk.startTime  >= chunkDuration){
            chunks.push({...currentChunk, text: currentChunk.text.trim()});
            currentChunk = {text : '', startTime: null, endTime: null};
        }

        
    }

    return chunks;

    
}


module.exports = {chunkTranscript};