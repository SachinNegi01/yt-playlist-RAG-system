const express = require('express')
const router = express.Router();
const {processPlaylist} = require('../services/videoProcessor.service')
const extractPlaylist = require('../utils/extractPlaylist')

router.post('/playlist', async (req, res) => {
    try{
        console.log("Request body", req.body)
        const playlistUrl = req.body.url
        const playlistId = await extractPlaylist(playlistUrl);

        const result = await processPlaylist(playlistUrl, playlistId);
        res.json({
            message: 'playlist processed successfully',
            playlist: result
        })
    } catch (error){
        res.status(500).json({
            error : error.message
        })
    }
});

module.exports = router