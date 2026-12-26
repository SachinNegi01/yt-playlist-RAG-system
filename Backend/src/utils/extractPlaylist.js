function extractPlaylistId(url){
    const match = url.match(/[?&]list=([^&]+)/)

    if(!match){
        throw new Error("Invalid playlist url - list parameter not found")

    }
    return match[1];
}

module.exports = extractPlaylistId