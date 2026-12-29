const axios = require('axios')

const API_KEY = process.env.YT_playlist_key
const BASE_URL = 'https://www.googleapis.com/youtube/v3';

async function fetchPlaylistInfo(playlistId){
    const response = await axios.get(`${BASE_URL}/playlists`, {
        params : {
            part : 'snippet',
            id: playlistId,
            key: API_KEY
        }
    });

    if(!response.data.items.length){
        throw new Error('Playlist not found')
    }

    const item = response.data.items[0];

    return {
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle
    };
}

async function fetchPlaylsitVideo(playlistId){
    const response = await axios.get(`${BASE_URL}/playlistItems`, {
        params: {
            part: 'snippet',
            playlistId: playlistId,
            maxResults: 50,
            key : API_KEY
        }
    });

    return (await response).data.items.map(item =>({
        videoId: item.snippet.resourceId.videoId,
        title: item.snippet.title
    }))

}

module.exports = {fetchPlaylsitVideo, fetchPlaylistInfo}