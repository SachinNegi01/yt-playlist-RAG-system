const express = require('express')
const router = express.Router()

const {searchQuery} = require('../services/query.service')

router.post('/query', async (req, res) => {
    try {
        console.log("Query route req bocy: ", req.body)
        const {playlistId, question} = req.body;
        
        if(!playlistId){
            return res.status(400).json({error: 'playlist is required'})
        }

        const results = await searchQuery(playlistId, question, 3);
        res.json({results});
    } catch (error){
        res.status(500).json({error: error.message})
    }
})


module.exports = router