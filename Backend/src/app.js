const express = require('express')
const cors = require('cors')
require('dotenv').config()
const axios = require('axios')

const extractPlaylistId = require('./utils/extractPlaylist')
const {fetchPlaylsitVideo, fetchPlaylistInfo} = require('./services/youtube.service')

const playlistRoutes = require('./routes/playlist.routes')
const queryRoutes = require('./routes/query.routes')





const app = express()
app.use(express.json())
app.use(cors())

app.use('/api', playlistRoutes)
app.use('/api', queryRoutes)


app.post('/fetchPlaylist', async (req, res) =>{
    try{
        const playlistUrl = req.body.url 
        // const playlistId = playlistUrl.match(/[?&]list=([^&]+)/)[1]
        console.log("getting playlist id...")
        const playlistId = extractPlaylistId(playlistUrl)
        console.log("got playlist id...")
        console.log('PlaylistId: ', playlistId)

         console.log("fetching playlist data...")
        const info = await fetchPlaylistInfo(playlistId)
        const videos = await fetchPlaylsitVideo(playlistId)

       
        // const response = await axios.get('https://www.googleapis.com/youtube/v3/playlistItems',{
        //     params : {
        //         part: 'snippet',
        //         playlistId: playlistId,
        //         maxResults: 50,
        //         key: process.env.YT_playlist_key
        //     }
        // })

        console.log("Got response from api... ")
        res.json({
            playlistId,
            title: info.title,
            channelTitle: info.channelTitle,
            totalVideos: videos.length,
            videos 
        });

    } catch (error) {
        console.log("error occured...")
        res.status(500).json({error : error.message})
    }
})








module.exports = app