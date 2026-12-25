const express = require('express')
const cors = require('cors')
require('dotenv').config()

const Playlist = require('./models/Playlist')



const app = express()
app.use(express.json())
app.use(cors())


app.post('/fetchPlaylist', async (req, res) =>{
    const playlisturl = req.body.url;
    console.log(playlisturl)
    res.status(200).json({
        message : "Playlist fetched successfully",
        url : playlisturl
    });
})






module.exports = app