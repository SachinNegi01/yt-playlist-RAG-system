const express = require('express')
const cors = require('cors')
require('dotenv').config()
const axios = require('axios')

const extractPlaylistId = require('./utils/extractPlaylist')

const Playlist = require('./models/Playlist')



const app = express()
app.use(express.json())
app.use(cors())


app.post('/fetchPlaylist', async (req, res) =>{
    try{
        const playlistUrl = req.body.url 
        // const playlistId = playlistUrl.match(/[?&]list=([^&]+)/)[1]
        const playlistId = extractPlaylistId(playlistUrl)
        console.log('PlaylistId: ', playlistId)

        console.log("calling yt api...")
        const response = await axios.get('https://www.googleapis.com/youtube/v3/playlistItems',{
            params : {
                part: 'snippet',
                playlistId: playlistId,
                maxResults: 50,
                key: process.env.YT_playlist_key
            }
        })

        console.log("Got response from api... ")
        res.json(response.data)

    } catch (error) {
        console.log("error occured...")
        res.status(500).json({error : error.message})
    }
})






module.exports = app